const express = require("express");
const cors = require("cors");
const pool = require("./db");
const argon2 = require("argon2");
const session = require("express-session");
const pgSession = require("connect-pg-simple")(session);
const { rateLimit } = require("express-rate-limit");
const helmet = require("helmet");

// Authentication login rate limiter
const loginLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 10,
    standardHeaders: "draft-7",
    legacyHeaders: false,
    skipSuccessfulRequests: true,
    message: {
        error: "Too many login attempts. Please try again later."
    }
});

// Authentication registration rate limiter
const registerLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 5,
    standardHeaders: "draft-7",
    legacyHeaders: false,
    message: {
        error: "Too many registration attempts. Please try again later."
    }
});

const app = express();
const PORT = 3000;


// HTTP security headers
app.use(helmet({
    strictTransportSecurity: false,
    contentSecurityPolicy: {
        directives: {
            "upgrade-insecure-requests": null
        }
    }
}));

 
const trustedOrigin = "http://localhost:5173";

app.use(cors({
    origin: trustedOrigin,
    credentials: true
}));

// CSRF protection through trusted-origin validation
app.use((req, res, next) => {

    const safeMethods = ["GET", "HEAD", "OPTIONS"];

    if (safeMethods.includes(req.method)) {
        return next();
    }

    const requestOrigin = req.get("Origin");

    if (requestOrigin !== trustedOrigin) {
        return res.status(403).json({
            error: "Request origin not allowed"
        });
    }

    next();
});


app.use(express.json({ limit: "16kb" }));

// Sessions must never start with a missing or weak signing secret.
if (!process.env.SESSION_SECRET || process.env.SESSION_SECRET.length < 32) {
    throw new Error("SESSION_SECRET must contain at least 32 characters in server/.env");
}

app.use(session({
  store: new pgSession({
    pool: pool,
    tableName: "sessions",
    createTableIfMissing: true,
  }),

  name: "expense.sid",
  secret: process.env.SESSION_SECRET,

  resave: false,
  saveUninitialized: false,

  cookie: {
    httpOnly: true,
    secure: false,
    sameSite: "lax",
    maxAge: 24 * 60 * 60 * 1000,
  },
}));

// AUTHENTICATION MIDDLEWARE
const requireAuth = (req, res, next) => {
    // checks whether a session exists and if the user is authenticated
    if (!req.session || !req.session.userId) {
        // immediately rejects unauthenticated requests
        return res.status(401).json({ error: "Authentication required" });
    }

    res.setHeader("Cache-Control", "no-store");
    next(); // allows authenticated requests to proceed to the next middleware or route handler
};


// Shared financial validation (decimal currency, calendar dates, and integer IDs).
const validText = (value, max) => typeof value === "string" &&
    value.trim().length > 0 && value.trim().length <= max;
const validAmount = (value, allowZero = false) => {
    if (typeof value !== "string" && typeof value !== "number") return false;
    const text = String(value).trim();
    return /^\d+(\.\d{1,2})?$/.test(text) && Number(text) <= 99999999.99 &&
        (allowZero ? Number(text) >= 0 : Number(text) > 0);
};
const validDate = (value) => {
    if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value) || value.startsWith("0000")) return false;
    const parsed = new Date(`${value}T00:00:00Z`);
    return Number.isFinite(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
};
const validId = (id) => /^\d+$/.test(id) && Number(id) > 0 && Number(id) <= 2147483647;

app.get("/", (req, res) => {
    res.send("Hello, Expense Tracker API is running");
});

app.post("/api/auth/register", registerLimiter, async (req, res) => {
    try {
        const { username, email, password } = req.body ?? {};

        // validate required fields
        if (
            typeof username !== "string" ||
            typeof email !== "string" ||
            typeof password !== "string" ||
            !username.trim() ||
            !email.trim() ||
            !password
        ) {
            return res.status(400).json({
                error: "Username, email, and password are required",
            });
        }

        const normalizedUsername = username.trim();
        const normalizedEmail = email.trim().toLowerCase();

        // validate username and email
        if (
            normalizedUsername.length > 100 ||
            normalizedEmail.length > 255 ||
            !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)
        ) {
            return res.status(400).json({
                error: "Invalid username or email",
            });
        }

        // validate password length
        if (password.length < 15 || password.length > 128) {
            return res.status(400).json({
                error: "Password must be between 15 and 128 characters",
            });
        }

        // check if the account already exists
        const existingUser = await pool.query(
            `SELECT id FROM users 
            WHERE LOWER(username) = LOWER($1)
            OR LOWER(email) = $2`,
            [normalizedUsername, normalizedEmail]
        );

        if (existingUser.rows.length > 0) {
            return res.status(409).json({
                error: "Username or email already exists",
            });
        }

        // securely hash the password
        const passwordHash = await argon2.hash(password, {
            type: argon2.argon2id,
            memoryCost: 19456,
            timeCost: 2,
            parallelism: 1,
        }); 

        // insert the new user into PostgreSQL
        const result = await pool.query(
            `INSERT INTO users (username, email, password_hash)
            VALUES ($1, $2, $3)
            RETURNING id, username, email, created_at`,
            [normalizedUsername, normalizedEmail, passwordHash]
        ); 

        res.status(201).json({
            message: "Account created successfully",
            user: result.rows[0],
        });
    } catch (error) {
        if (error.code === "23505") {
            return res.status(409).json({
                error: "Username or email already exists",
            });
        } 

        console.error("Registration error:", error);
        res.status(500).json({
            error: "Unable to create account due to a server error",
        });
    }
});


app.post("/api/auth/login", loginLimiter, async (req, res) => {
    try {
        const { username, password } = req.body ?? {};

        // validate required fields
        if (
            typeof username !== "string" ||
            typeof password !== "string" ||
            !username.trim() ||
            !password ||
            username.trim().length > 100 ||
            password.length > 128
        ) {
            return res.status(400).json({
                error: "Invalid username or password",
            });
        }

        const normalizedUsername = username.trim();

        // find the user in PostgreSQL
        const result = await pool.query(
            `SELECT id, username, email, password_hash
            FROM users
            WHERE LOWER(username) = LOWER($1)`,
            [normalizedUsername]
        );

        if (result.rows.length === 0) {
            return res.status(401).json({
                error: "Invalid username or password",
            });
        }

        const user = result.rows[0];

        // verify the password
        const validPassword = await argon2.verify(user.password_hash, password);

        if (!validPassword) {
            return res.status(401).json({
                error: "Invalid username or password",
            });
        }

        // Generate a new session after successful login
        req.session.regenerate((error) => {
            if (error) {
                console.error("Session regeneration error:", error);

                return res.status(500).json({
                    error: "Unable to create session",
                });
            }

            req.session.userId = user.id;

            req.session.save((error) => {
                if (error) {
                    console.error("Session save error:", error);

                    return res.status(500).json({
                        error: "Unable to save session",
                    });
                }

                res.status(200).json({
                    message: "Login successful",
                    user: {
                        id: user.id,
                        username: user.username,
                        email: user.email,
                    },
                });
            });
        });
    } catch (error) {
        console.error("Login error:", error);
        res.status(500).json({
            error: "Unable to log in",
        });
    }
});

app.get("/api/auth/me", async (req, res) => {

    res.setHeader("Cache-Control", "no-store");

    try {
        if (!req.session.userId) {
            return res.status(401).json({
                error: "Not authenticated",
            });
        }

        const result = await pool.query(
            `SELECT id, username, email, created_at
            FROM users
            WHERE id = $1`,
            [req.session.userId]
        );

        if (result.rows.length === 0) {
            return res.status(401).json({
                error: "Not authenticated",
            });
        }

        res.json({ user: result.rows[0] });
    } catch (error) {
        console.error("Session verification error:", error);
        res.status(500).json({
            error: "Unable to verify session",
        });
    }
});


app.post("/api/auth/logout", requireAuth, (req, res) => {
  req.session.destroy((error) => {
    if (error) {
      console.error("Logout error:", error);

      return res.status(500).json({
        error: "Unable to log out",
      });
    }

    res.clearCookie("expense.sid", {
      httpOnly: true,
      secure: false,
      sameSite: "lax",
      path: "/",
    });

    res.status(200).json({
      message: "Logout successful",
    });
  });
});


app.get("/api/income", requireAuth, async (req, res) => {
    try {
        const result = await pool.query(
            `SELECT * FROM income
             WHERE user_id = $1
             ORDER BY date DESC`,
            [req.session.userId]
        );

        res.json(result.rows);

    } catch (error) {
        console.error("Error fetching income:", error.message);

        res.status(500).json({
            error: "Unable to fetch income",
        });
    }
});


app.post("/api/income", requireAuth, async (req, res) => {
  try {
    const { source, amount, category, date } = req.body ?? {};

    if (!validText(source, 255) || !validAmount(amount) || !validText(category, 100)) {
        return res.status(400).json({
            error: "Invalid income information",
        });
    }

    if (!validDate(date)) {
        return res.status(400).json({
            error: "Invalid income date",
        });
    }

    const result = await pool.query(
      `INSERT INTO income
       (source, amount, category, date, user_id)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING *`,
      [source.trim(), amount, category.trim(), date, req.session.userId]
    );

    res.status(201).json(result.rows[0]);

  } catch (error) {
    console.error("Error creating income:", error.message);

    res.status(500).json({
      error: "Unable to create income",
    });
  }
});


app.put("/api/income/:id", requireAuth, async (req, res) => {
  try {
    const { id } = req.params;
    if (!validId(id)) return res.status(400).json({ error: "Invalid record ID" });
    const { source, amount, category, date } = req.body ?? {};

    if (!validText(source, 255) || !validAmount(amount) || !validText(category, 100)) {
      return res.status(400).json({
        error: "Invalid income information",
      });
    }

    if (!validDate(date)) {
      return res.status(400).json({
        error: "Invalid income date",
      });
    }

    const result = await pool.query(
      `UPDATE income
       SET source = $1,
           amount = $2,
           category = $3,
           date = $4
       WHERE id = $5 AND user_id = $6
       RETURNING *`,
      [source.trim(), amount, category.trim(), date, id, req.session.userId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        error: "Income not found",
      });
    }

    res.json(result.rows[0]);

  } catch (error) {
    console.error("Error updating income:", error.message);

    res.status(500).json({
      error: "Unable to update income",
    });
  }
});


app.delete("/api/income/:id", requireAuth, async (req, res) => {
  try {
    const { id } = req.params;
    if (!validId(id)) return res.status(400).json({ error: "Invalid record ID" });

    const result = await pool.query(
      `DELETE FROM income
       WHERE id = $1 AND user_id = $2
       RETURNING *`,
      [id, req.session.userId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        error: "Income not found",
      });
    }

    res.json(result.rows[0]);

  } catch (error) {
    console.error("Error deleting income:", error.message);

    res.status(500).json({
      error: "Unable to delete income",
    });
  }
});


app.get("/api/recurring-expenses", requireAuth, async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT * FROM recurring_expenses
       WHERE user_id = $1
       ORDER BY next_due_date ASC`,
      [req.session.userId]
    );

    res.json(result.rows);

  } catch (error) {
    console.error("Error fetching recurring expenses:", error.message);

    res.status(500).json({
      error: "Unable to fetch recurring expenses",
    });
  }
});


app.post("/api/recurring-expenses", requireAuth, async (req, res) => {
  try {
    const {
      description,
      amount,
      category,
      frequency,
      next_due_date
    } = req.body ?? {};

    if (!validText(description, 255) || !validAmount(amount) || !validText(category, 100) || !validDate(next_due_date)) {
        return res.status(400).json({
            error: "Invalid recurring expense information",
        });
    }

    const validFrequencies = ["weekly", "monthly", "yearly"];

    if (!validFrequencies.includes(frequency)) {
        return res.status(400).json({
            error: "Invalid recurring expense frequency",
        });
    }

    const result = await pool.query(
      `INSERT INTO recurring_expenses
       (description, amount, category, frequency,
        next_due_date, user_id)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING *`,
      [
        description.trim(),
        amount,
        category.trim(),
        frequency,
        next_due_date,
        req.session.userId,
      ]
    );

    res.status(201).json(result.rows[0]);

  } catch (error) {
    console.error("Error creating recurring expense:", error.message);

    res.status(500).json({
      error: "Unable to create recurring expense",
    });
  }
});


app.post("/api/recurring-expenses/process-due", requireAuth, async (req, res) => {
  let client;
  let discardClient = false;

  try {
    client = await pool.connect();
    await client.query("BEGIN");

    const dueExpenses = await client.query(
        `SELECT * FROM recurring_expenses
        WHERE active = TRUE
        AND next_due_date <= CURRENT_DATE
        AND user_id = $1
        FOR UPDATE`,
        [req.session.userId]
    );

    const processed = [];

    for (const recurring of dueExpenses.rows) {
      const expenseResult = await client.query(
        `INSERT INTO expenses (description, amount, category, date, user_id)
         VALUES ($1, $2, $3, $4, $5)
         RETURNING *`,
        [
          recurring.description,
          recurring.amount,
          recurring.category,
          recurring.next_due_date,
          recurring.user_id
        ]
      );

        let nextDueDate = new Date(recurring.next_due_date);

        if (recurring.frequency === "weekly") {
            nextDueDate.setDate(nextDueDate.getDate() + 7);
        } else if (recurring.frequency === "monthly") {
            nextDueDate.setMonth(nextDueDate.getMonth() + 1);
        } else if (recurring.frequency === "yearly") {
            nextDueDate.setFullYear(nextDueDate.getFullYear() + 1);
        } else {
          throw new Error("Invalid recurring expense frequency");
        }

      const recurringResult = await client.query(
        `UPDATE recurring_expenses
        SET next_due_date = $1
        WHERE id = $2 AND user_id = $3
        RETURNING *`,
        [nextDueDate, recurring.id, req.session.userId]
      );

      processed.push({
        expense: expenseResult.rows[0],
        recurringExpense: recurringResult.rows[0],
      });
    }

    await client.query("COMMIT");

        res.json({
      processedCount: processed.length,
      processed,
    });

  } catch (error) {
    if (client) {
      try {
        await client.query("ROLLBACK");
      } catch (rollbackError) {
            discardClient = true;
            console.error("Rollback error:", rollbackError);
        }
    }

    console.error("Recurring expense processing error:", error);

    res.status(500).json({
      error: "Unable to process recurring expenses",
    });

  } finally {
    if (client) {
      client.release(discardClient);
    }
  }
});

app.patch("/api/recurring-expenses/:id/status", requireAuth, async (req, res) => {
    try {
        const { id } = req.params;
    if (!validId(id)) return res.status(400).json({ error: "Invalid record ID" });
        const { active } = req.body ?? {};

        if (typeof active !== "boolean") {
            return res.status(400).json({
                error: "Active status must be a boolean",
            });
        }

        const result = await pool.query(
            `UPDATE recurring_expenses
            SET active = $1
            WHERE id = $2 AND user_id = $3
            RETURNING *`,
            [active, id, req.session.userId]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                error: "Recurring expense not found",
            });
        }

        res.json(result.rows[0]);
    } catch (error) {
        console.error("Error updating recurring expense status:", error.message);
        res.status(500).json({
            error: "Unable to update recurring expense status",
        });
    }
});

app.delete("/api/recurring-expenses/:id", requireAuth, async (req, res) => {
  try {
    const { id } = req.params;
    if (!validId(id)) return res.status(400).json({ error: "Invalid record ID" });

    const result = await pool.query(
      `DELETE FROM recurring_expenses
       WHERE id = $1 AND user_id = $2
       RETURNING id`,
      [id, req.session.userId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        error: "Recurring expense not found",
      });
    }

    res.json({
      message: "Recurring expense deleted successfully",
    });

  } catch (error) {
    console.error(
      "Error deleting recurring expense:",
      error.message
    );

    res.status(500).json({
      error: "Unable to delete recurring expense",
    });
  }
});


app.get("/api/expenses", requireAuth, async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT * FROM expenses
       WHERE user_id = $1
       ORDER BY date DESC`,
      [req.session.userId]
    );

    res.json(result.rows);

  } catch (error) {
    console.error("Error fetching expenses:", error.message);

    res.status(500).json({
      error: "Unable to fetch expenses",
    });
  }
});

app.post("/api/expenses", requireAuth, async (req, res) => {
    try {
        const { description, amount, category, date } = req.body ?? {};
    if (!validText(description, 255) || !validAmount(amount) || !validText(category, 100) || !validDate(date)) {
        return res.status(400).json({ error: "Invalid expense information" });
    }

        const result = await pool.query(
            `INSERT INTO expenses (description, amount, category, date, user_id)
            VALUES ($1, $2, $3, $4, $5)
            RETURNING *`,
            [description.trim(), amount, category.trim(), date, req.session.userId]
        );

        res.status(201).json(result.rows[0]);
    } catch (error) {
        console.error("Error creating expense:", error.message);
        
        res.status(500).json({
          error: "Unable to create expense"
        });
    }
});

app.put("/api/expenses/:id", requireAuth, async (req, res) => {
  try {
    const { id } = req.params;
    if (!validId(id)) return res.status(400).json({ error: "Invalid record ID" });

    const { description, amount, category, date } = req.body ?? {};
    if (!validText(description, 255) || !validAmount(amount) || !validText(category, 100) || !validDate(date)) {
        return res.status(400).json({ error: "Invalid expense information" });
    }


    const result = await pool.query(
      `UPDATE expenses
       SET description = $1,
           amount = $2,
           category = $3,
           date = $4
       WHERE id = $5 AND user_id = $6
       RETURNING *`,
      [description.trim(), amount, category.trim(), date, id, req.session.userId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        error: "Expense not found",
      });
    }

    res.json(result.rows[0]);

  } catch (error) {
    console.error("Error updating expense:", error.message);

    res.status(500).json({
      error: "Unable to update expense",
    });
  }
});

app.delete("/api/expenses/:id", requireAuth, async (req, res) => {
    try {
        const { id } = req.params;
    if (!validId(id)) return res.status(400).json({ error: "Invalid record ID" });

        const result = await pool.query(
            `DELETE FROM expenses WHERE id = $1 AND user_id = $2 
            RETURNING id`, 
            [id, req.session.userId]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                error: "Expense not found",
            });
        }

    res.json(result.rows[0]);
} catch (error) {
    console.error("Error deleting expense:", error);
    res.status(500).json({
        error: "Unable to delete expense",
    });
}
});


app.get("/api/budgets/:month", requireAuth, async (req, res) => {
  try {
    const { month } = req.params;

    if (!validDate(`${month}-01`)) {
        return res.status(400).json({
            error: "Invalid budget month",
        });
    }

    const normalizedMonth = `${month}-01`;

    const result = await pool.query(
      `SELECT * FROM budgets
       WHERE month = $1 AND user_id = $2`,
      [normalizedMonth, req.session.userId]
    );

    if (result.rows.length === 0) {
      return res.json(null);
    }

    res.json(result.rows[0]);

  } catch (error) {
    console.error("Error fetching budget:", error.message);

    res.status(500).json({
      error: "Unable to fetch budget",
    });
  }
});

app.put("/api/budgets/:month", requireAuth, async (req, res) => {
  try {
    const { month } = req.params;
    const { amount } = req.body ?? {};

    if (!validDate(`${month}-01`)) {
        return res.status(400).json({
            error: "Invalid budget month",
        });
    }

    const normalizedMonth = `${month}-01`;

    if (!validAmount(amount, true)) {
      return res.status(400).json({
        error: "Invalid budget amount",
      });
    }

    const result = await pool.query(
      `INSERT INTO budgets (month, amount, user_id)
       VALUES ($1, $2, $3)
       ON CONFLICT (user_id, month)
       DO UPDATE SET amount = EXCLUDED.amount
       RETURNING *`,
      [normalizedMonth, amount, req.session.userId]
    );

    res.json(result.rows[0]);

  } catch (error) {
    console.error("Error saving budget:", error.message);

    res.status(500).json({
      error: "Unable to save budget",
    });
  }
});


// Global error-handling middleware
app.use((err, req, res, next) => {

    if (res.headersSent) {
        return next(err);
    }

    // Handle malformed JSON requests
    if (err.type === "entity.parse.failed") {
        return res.status(400).json({
            error: "Invalid JSON request"
        });
    }

    if (err.type === "entity.too.large") {
        return res.status(413).json({ error: "Request body too large" });
    }

    // Handle unexpected server errors
    console.error("Unhandled server error:", err.name);

    return res.status(500).json({
        error: "Internal server error"
    });
});


// Export the app for isolated API tests without binding the production port.
if (require.main === module) {
    app.listen(PORT, () => {
        console.log(`Server is running on port ${PORT}`);
    });
}

module.exports = app;