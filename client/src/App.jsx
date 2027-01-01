import CategorySection from "./components/CategorySection";
import BudgetSection from "./components/BudgetSection";
import DashboardSummary from "./components/DashboardSummary";
import { apiFetch, authenticatedFetch } from "./services/api";
import { formatDate } from "./utils/formatters";
import AuthForm from "./AuthForm";
import { useEffect, useMemo, useRef, useState } from "react";
import "./App.css";

function App() {
  const [user, setUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [sessionError, setSessionError] = useState("");
  const [requestError, setRequestError] = useState("");
  const [recordsLoading, setRecordsLoading] = useState(true);
  const [recordsFailed, setRecordsFailed] = useState(false);
  const [budgetFailed, setBudgetFailed] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);
  const [busy, setBusy] = useState(false);
  const mutationLock = useRef(false);
  const beginMutation = () => {
    if (mutationLock.current || recordsLoading || recordsFailed) return false;
    mutationLock.current = true;
    setBusy(true);
    setRequestError("");
    return true;
  };
  const endMutation = () => { mutationLock.current = false; setBusy(false); }; 
  
  useEffect(() => {
  const checkSession = async () => {
    try {
      const response = await apiFetch(
        "/api/auth/me",
        {
          credentials: "include",
          cache: "no-store",
        }
      );

      if (response.status === 401) {
        setUser(null);
        return;
      }

      if (!response.ok) {
        throw new Error("Unable to verify session");
      }

      const data = await response.json();

      setUser(data.user);

    } catch (error) {
      console.error("Session error:", error);
      setSessionError(error.message);
    } finally {
      setAuthLoading(false);
    }
  };

  checkSession();
}, []);

  const [expenses, setExpenses] = useState([]);
  const [editingId, setEditingId] = useState(null);

  const [description, setDescription] = useState("");
  const [amount, setAmount] = useState("");
  const [category, setCategory] = useState("");
  const [date, setDate] = useState("");

  const [formError, setFormError] = useState("");

  const [theme, setTheme] = useState(() => {
    return localStorage.getItem("theme") || "dark";
  });

  const [categoryFilter, setCategoryFilter] = useState("All");
  const [sortOrder, setSortOrder] = useState("newest"); 

  const [budgetMonth, setBudgetMonth] = useState(
    `${new Date().getFullYear()}-${String(new Date().getMonth() + 1).padStart(2, "0")}`
  );

  const [budgetAmount, setBudgetAmount] = useState("");
  const [savedBudget, setSavedBudget] = useState(null);
  const [budgetLoading, setBudgetLoading] = useState(true);
  const [budgetSaving, setBudgetSaving] = useState(false);

  const [recurringExpenses, setRecurringExpenses] = useState([]);

  const [recurringDescription, setRecurringDescription] = useState("");
  const [recurringAmount, setRecurringAmount] = useState("");
  const [recurringCategory, setRecurringCategory] = useState("");
  const [recurringFrequency, setRecurringFrequency] = useState("monthly");
  const [recurringDueDate, setRecurringDueDate] = useState("");

  const [processingRecurring, setProcessingRecurring] =
    useState(false);

  const [recurringMessage, setRecurringMessage] =
    useState("");

  const [income, setIncome] = useState([]);

  const [incomeSource, setIncomeSource] = useState("");
  const [incomeAmount, setIncomeAmount] = useState("");
  const [incomeCategory, setIncomeCategory] = useState("");
  const [incomeDate, setIncomeDate] = useState("");

  const [editingIncomeId, setEditingIncomeId] = useState(null);


  const fetchRecurringExpenses = async () => {
  try {
    const response = await authenticatedFetch(
      "/api/recurring-expenses", {
        credentials: "include",
      }
    );

    if (!response.ok) {
      throw new Error("Failed to fetch recurring expenses");
    }

    const data = await response.json();


    if (!Array.isArray(data)) {


      throw new Error("Invalid recurring expense response");


    }


    setRecurringExpenses(data);
  } catch (error) {
    console.error("Error fetching recurring expenses:", error);
      setRequestError(error.message);
  }
};


  const handleRecurringSubmit = async (e) => {
  e.preventDefault();

  if (
    !recurringDescription.trim() ||
    !recurringAmount ||
    Number(recurringAmount) <= 0 ||
    !recurringCategory.trim() ||
    !recurringFrequency ||
    !recurringDueDate
  ) {
    return;
  }

  if (!beginMutation()) return;
  try {
    const response = await authenticatedFetch(
      "/api/recurring-expenses",
      {
        credentials: "include",
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          description: recurringDescription,
          amount: recurringAmount,
          category: recurringCategory,
          frequency: recurringFrequency,
          next_due_date: recurringDueDate,
        }),
      }
    );

    if (!response.ok) {
      throw new Error("Failed to create recurring expense");
    }

    const newRecurringExpense = await response.json();

    setRecurringExpenses((current) => [...current, newRecurringExpense,]);

    setRecurringDescription("");
    setRecurringAmount("");
    setRecurringCategory("");
    setRecurringFrequency("monthly");
    setRecurringDueDate("");
  } catch (error) {
    console.error("Error creating recurring expense:", error);
      setRequestError(error.message);
  } finally { endMutation(); }
};


const handleRecurringDelete = async (id) => {
  const confirmed = window.confirm(
    "Are you sure you want to delete this recurring expense?"
  );

  if (!confirmed) {
    return;
  }

  if (!beginMutation()) return;
  try {
    const response = await authenticatedFetch(
      `/api/recurring-expenses/${id}`,
      {
        credentials: "include",
        method: "DELETE",
      }
    );

    if (!response.ok) {
      throw new Error("Failed to delete recurring expense");
    }

    setRecurringExpenses((current) => 
      current.filter((expense) => expense.id !== id)
    );
  } catch (error) {
    console.error("Error deleting recurring expense:", error);
      setRequestError(error.message);
  } finally { endMutation(); }
};


const handleRecurringToggle = async (expense) => {
  if (!beginMutation()) return;
  try {
    const response = await authenticatedFetch(
      `/api/recurring-expenses/${expense.id}/status`,
      {
        credentials: "include",
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          active: !expense.active,
        }),
      }
    );

    if (!response.ok) {
      throw new Error("Failed to update recurring expense");
    }

    const updatedExpense = await response.json();

    setRecurringExpenses((current) => 
      current.map((item) =>
        item.id === updatedExpense.id ? updatedExpense : item
        )
      );
  } catch (error) {
    console.error(
      "Error updating recurring expense:",
      error
    );
    setRequestError(error.message);
  } finally { endMutation(); }
};
 

const handleIncomeSubmit = async (e) => {
    e.preventDefault();

    if (
      !incomeSource.trim() ||
      !incomeAmount ||
      Number(incomeAmount) <= 0 ||
      !incomeCategory.trim() ||
      !incomeDate
    ) {
      return;
    }

    if (!beginMutation()) return;
  try {
      const url = editingIncomeId
        ? `/api/income/${editingIncomeId}`
        : "/api/income";

      const method = editingIncomeId ? "PUT" : "POST";

      const response = await authenticatedFetch(url, {
          credentials: "include",
          method,
          headers: {
            "Content-Type" : "application/json",
          },
          body: JSON.stringify({
            source: incomeSource,
            amount: incomeAmount,
            category: incomeCategory,
            date: incomeDate,
          }),
        }
      );

      if (!response.ok) {
        throw new Error("Failed to add income");
      }

      const savedIncome = await response.json();

      if (editingIncomeId) {
        setIncome((current) => 
          current.map((item) =>
            item.id === savedIncome.id ? savedIncome : item
          )
        );
      } else {
        setIncome((current) => [
          savedIncome,
          ...current,
        ]);
      }

      setIncomeSource("");
      setIncomeAmount("");
      setIncomeCategory("");
      setIncomeDate("");
      setEditingIncomeId(null);
    } catch (error) {
      console.error("Error adding income:", error)
      setRequestError(error.message);
    } finally { endMutation(); }
  };

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
    localStorage.setItem("theme", theme);
  }, [theme]);

  const toggleTheme = () => {
    setTheme((prevTheme) => (prevTheme === "dark" ? "light" : "dark"));
  };

  const fetchExpenses = async () => {
    try {
      const response = await authenticatedFetch("/api/expenses", {
        credentials: "include",
      });
      if (!response.ok) {
        throw new Error("Failed to fetch expenses");
      }
      const data = await response.json();
      if (!Array.isArray(data)) {
        throw new Error("Invalid expense response");
      }
      setExpenses(data);
    } catch (error) {
      console.error("Error fetching expenses:", error);
      setRequestError(error.message);
    }
  };

  
  const userId = user?.id;

  // Load only the signed-in user's records, canceling in-flight requests
  // when the active account changes or the component unmounts.
  useEffect(() => {
    if (!userId) return;

    const controller = new AbortController();
    const loadRecords = async (endpoint, setter) => {
      try {
        const response = await authenticatedFetch(`/api/${endpoint}`, {
          credentials: "include",
          signal: controller.signal,
        });
        if (!response.ok) throw new Error(`Failed to fetch ${endpoint}`);
        const records = await response.json();
        if (!Array.isArray(records)) throw new Error(`Invalid ${endpoint} response`);
        if (!controller.signal.aborted) setter(records);
      } catch (error) {
        if (!controller.signal.aborted && error.name !== "AbortError") {
          setRecordsFailed(true);
          setRequestError(error.message);
        }
      }
    };

    void Promise.all([
      loadRecords("income", setIncome),
      loadRecords("expenses", setExpenses),
      loadRecords("recurring-expenses", setRecurringExpenses),
    ]).finally(() => { if (!controller.signal.aborted) setRecordsLoading(false); });

    return () => controller.abort();
  }, [userId, reloadKey]);

  useEffect(() => {
  if (!userId || !budgetMonth) return;
  const controller = new AbortController();
  authenticatedFetch(`/api/budgets/${budgetMonth}`, {
    signal: controller.signal,
    credentials: "include",
  })
    .then((response) => {
      if (!response.ok) {
        throw new Error("Failed to fetch budget");
      }

      return response.json();
    })
    .then((data) => {
      if (controller.signal.aborted) return;
      setSavedBudget(data ? { month: budgetMonth, amount: data.amount } : null);
      if (data) {
        setBudgetAmount(data.amount);
      } else {
        setBudgetAmount("");
      }
    })
    .catch((error) => {
      if (!controller.signal.aborted && error.name !== "AbortError") {
        setBudgetFailed(true);
        console.error("Error fetching budget:", error);
      setRequestError(error.message);
      }
    }).finally(() => { if (!controller.signal.aborted) setBudgetLoading(false); });
  return () => controller.abort();
}, [budgetMonth, userId, reloadKey]);


  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!description.trim()) {
      setFormError("Please enter a description.");
      return;
    }

    if (!amount || Number(amount) <= 0) {
      setFormError("Please enter an amount greater than $0.");
      return;
    }

    if (!category.trim()) {
      setFormError("Please enter a category.");
      return;
    }

    if (!date) {
      setFormError("Please select a date.");
      return;
    }

    setFormError("");

    const expenseData = {
      description,
      amount,
      category,
      date,
    };



    if (!beginMutation()) return;
  try {
      if (editingId) {
        const response = await authenticatedFetch(`/api/expenses/${editingId}`, {
          credentials: "include",
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(expenseData),
        });

        if(!response.ok) {
          throw new Error("Failed to update expense");
        }

        const updatedExpense = await response.json();

        setExpenses((current) => current.map((expense) => 
          (expense.id === editingId ? updatedExpense : expense)));

        setEditingId(null);
      } else {
        const response = await authenticatedFetch("/api/expenses", {
          credentials: "include",
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(expenseData),
        });

        if(!response.ok) {
          throw new Error("Failed to add expense");
        }

        const savedExpense = await response.json();

        setExpenses((current) => [...current, savedExpense]);
      }
      
      setDescription("");
      setAmount("");
      setCategory("");
      setDate("");
    } catch (error) {
      console.error("Error adding expense:", error);
      setRequestError(error.message);
    } finally { endMutation(); }
  };

const handleIncomeDelete = async (id) => {
  const confirmed = window.confirm(
    "Are you sure you want to delete this income record?"
  );

  if (!confirmed) {
    return;
  }

  if (!beginMutation()) return;
  try {
    const response = await authenticatedFetch(
      `/api/income/${id}`,
      {
        credentials: "include",
        method: "DELETE",
      }
    );

    if (!response.ok) {
      throw new Error("Failed to delete income");
    }

    setIncome((current) => 
      current.filter((item) => item.id !== id)
    );
  } catch (error) {
    console.error("Error deleting income:", error);
      setRequestError(error.message);
  } finally { endMutation(); }
};

const handleIncomeEdit = (item) => {
  setEditingIncomeId(item.id);

  setIncomeSource(item.source);
  setIncomeAmount(item.amount);
  setIncomeCategory(item.category);
  setIncomeDate(item.date.split("T")[0]);
};


const handleDelete = async (id) => {
  const confirmed = window.confirm("Are you sure you want to delete this expense?");
  if (!confirmed) return;

  if (!beginMutation()) return;
  try {
    const response = await authenticatedFetch(`/api/expenses/${id}`, {
      credentials: "include",
      method: "DELETE",
    });

    if (!response.ok) {
      throw new Error("Failed to delete expense");
    }

    setExpenses((current) => current.filter((expense) => expense.id !== id));
  } catch (error) {
    console.error("Error deleting expense:", error);
      setRequestError(error.message);
  } finally { endMutation(); }
};

const handleEdit = (expense) => {
  setEditingId(expense.id);
  setDescription(expense.description);
  setAmount(expense.amount);
  setCategory(expense.category);
  setDate(expense.date.split("T")[0]);
};


const totalSpent = useMemo(() => expenses.reduce((total, expense) => {
  return total + Number(expense.amount);
}, 0), [expenses]);

const expenseCount = expenses.length;

const averageExpense = expenseCount > 0 ? totalSpent / expenseCount : 0;

const totalIncome = useMemo(() => income.reduce((total, item) => {
  return total + Number(item.amount);
}, 0), [income]);

const netBalance = totalIncome - totalSpent;

const categories = useMemo(() => [
  "All",
  ...new Set(expenses.map((expense) => expense.category)),
], [expenses]);


const filteredExpenses = useMemo(() => expenses.filter((expense) => {
  if (categoryFilter === "All") return true;

  return expense.category === categoryFilter;
})
.sort((a, b) => {
  if (sortOrder === "highest") {
    return Number(b.amount) - Number(a.amount);
  }

  if (sortOrder === "lowest") {
    return Number(a.amount) - Number(b.amount);
  }

  if (sortOrder === "oldest") {
    return new Date(a.date) - new Date(b.date);
  }

  return new Date(b.date) - new Date(a.date);
}), [expenses, categoryFilter, sortOrder]);


const monthlyExpenses = useMemo(() => expenses.filter((expense) => {
  return expense.date.split("T")[0].slice(0, 7) === budgetMonth;
}), [expenses, budgetMonth]);

const monthlySpent = useMemo(() => monthlyExpenses.reduce((total, expense) => {
  return total + Number(expense.amount);
}, 0), [monthlyExpenses]);

const budget = savedBudget?.month === budgetMonth ? Number(savedBudget.amount) : 0;

const remainingBudget = budget - monthlySpent;

const budgetPercent = budget > 0 ? (monthlySpent / budget) * 100 : 0;

const progressPercent = Math.min(budgetPercent, 100);


const handleBudgetSave = async () => {
  if (budgetFailed || budgetLoading || budgetSaving || !budgetMonth || String(budgetAmount).trim() === "" || !Number.isFinite(Number(budgetAmount)) || Number(budgetAmount) < 0) {
    return;
  }

  if (!beginMutation()) return;
  try {
    setBudgetSaving(true);
    const response = await authenticatedFetch(`/api/budgets/${budgetMonth}`, {
      credentials: "include",
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ amount: budgetAmount }),
    });

    if (!response.ok) {
      throw new Error("Failed to save budget");
    }

    const savedBudget = await response.json();


    setSavedBudget({ month: budgetMonth, amount: savedBudget.amount });
    setBudgetAmount(savedBudget.amount);
  } catch (error) {
    console.error("Error saving budget:", error);
      setRequestError(error.message);
  } finally { endMutation(); setBudgetSaving(false); }
};


const spendingByCategory = useMemo(() => expenses.reduce((totals, expense) => {
  const category = expense.category;
  const amount = Number(expense.amount);

  if (totals[category]) {
    totals[category] += amount;
  } else {
    totals[category] = amount;
  }

  return totals;
}, Object.create(null)), [expenses]);


const categoryData = useMemo(() => Object.entries(spendingByCategory)
  .map(([category, amount]) => ({
    category,
    amount,
  }))
  .sort((a, b) => b.amount - a.amount), [spendingByCategory]);


const highestCategoryAmount =
  categoryData.length > 0 ? categoryData[0].amount : 0;


const handleProcessDueExpenses = async () => {
  if (!beginMutation()) return;
  try {
    setProcessingRecurring(true);
    setRecurringMessage("");

    const response = await authenticatedFetch(
      "/api/recurring-expenses/process-due",
      {
        credentials: "include",
        method: "POST",
      }
    );

    if (!response.ok) {
      throw new Error("Failed to process recurring expenses");
    }

    const data = await response.json();

    setRecurringMessage(
      `${data.processedCount} recurring expense${
        data.processedCount === 1 ? "" : "s"
      } processed.${data.moreDue ? " More overdue expenses remain. Click Process Due Expenses again." : ""}`
    );

    await Promise.all([fetchExpenses(), fetchRecurringExpenses()]);
  } catch (error) {
    console.error(
      "Error processing recurring expenses:",
      error
    );

    setRecurringMessage(
      error.message || "Unable to process recurring expenses."
    );
  } finally { endMutation();
    setProcessingRecurring(false);
  }
};

const handleLogout = async () => {
  try {
    const response = await apiFetch(
      "/api/auth/logout",
      {
        method: "POST",
        credentials: "include",
      }
    );

    if (!response.ok && response.status !== 401) {
      throw new Error("Unable to log out");
    }

    // Return to the login screen and reset application state
    window.location.reload();

  } catch (error) {
    console.error("Logout error:", error);
    window.alert("Unable to log out. Please try again.");
  }
};


if (authLoading) {
  return (
    <div className="auth-container">
      <p role="status">Loading Expense Tracker...</p>
    </div>
  );
}

if (sessionError) {
  return (
    <div className="auth-container">
      <div role="alert"><p>{sessionError}</p><button className="primary-button" onClick={() => window.location.reload()}>Retry connection</button></div>
    </div>
  );
}

if (!user) {
  return <AuthForm onLogin={setUser} />;
}

  return (
    <div className="app-container">
      <a className="skip-link" href="#main-content">Skip to dashboard</a>
      <header className="app-header">
        <div>
          <h1>Expense Tracker</h1>
          <p>Welcome back, {user.username}!</p>
        </div>

        <button 
          className="theme-toggle" 
          onClick={toggleTheme} 
          aria-label="Toggle light and dark theme">{theme === "dark" ? "🌞 Light Mode" : "🌙 Dark Mode"}
        </button>

        <button className="logout-button" disabled={busy} onClick={handleLogout}>Logout</button>
      </header>
      <main id="main-content" tabIndex={-1}>

      {requestError && <div className="form-error" role="alert">{requestError} <button type="button" onClick={() => setRequestError("")}>Dismiss</button></div>}
      <div className="reliability-status">
        <span role="status">
        {recordsLoading ? "Loading financial records…" : recordsFailed ? "Financial records could not be fully loaded. Displayed totals may be incomplete." : busy ? "Saving changes…" : ""}</span>
        <button type="button" disabled={busy || recordsLoading || budgetLoading} onClick={() => { setRequestError(""); setRecordsLoading(true); setRecordsFailed(false); setBudgetFailed(false); setBudgetLoading(Boolean(budgetMonth)); setBudgetAmount(""); setSavedBudget(null); setReloadKey(key => key + 1); }}>Refresh records</button>
      </div>
      <DashboardSummary recordsLoading={recordsLoading} totalIncome={totalIncome} totalSpent={totalSpent} netBalance={netBalance} averageExpense={averageExpense} />

      <BudgetSection budgetMonth={budgetMonth} busy={busy} budgetSaving={budgetSaving} setBudgetLoading={setBudgetLoading} setBudgetAmount={setBudgetAmount} setBudgetMonth={(month) => { setBudgetFailed(false); setBudgetLoading(Boolean(month)); setSavedBudget(null); setBudgetMonth(month); }} budgetLoading={budgetLoading} budgetFailed={budgetFailed} budgetAmount={budgetAmount} handleBudgetSave={handleBudgetSave} recordsLoading={recordsLoading} recordsFailed={recordsFailed} budget={budget} monthlySpent={monthlySpent} remainingBudget={remainingBudget} budgetPercent={budgetPercent} progressPercent={progressPercent} />

      <CategorySection categoryData={categoryData} highestCategoryAmount={highestCategoryAmount} />


      <section className="recurring-section">
        <div className="recurring-header">
          <h2>Recurring Expenses</h2>

          <button
            className="primary-button"
            onClick={handleProcessDueExpenses}
            disabled={busy || recordsLoading || recordsFailed || processingRecurring}
          >
            {processingRecurring ? "Processing..." : "Process Due Expenses"}
          </button>
        </div>

        {recurringMessage && (
          <p className="recurring-message" role="status">{recurringMessage}</p>
        )}

        <form
          className="recurring-form"
          onSubmit={handleRecurringSubmit}
        >
        <input
          type="text"
          placeholder="Description"
          aria-label="Recurring description"
           disabled={busy}
            value={recurringDescription}
          onChange={(e) =>
          setRecurringDescription(e.target.value)
        }
          required
      />

        <input
          type="number"
          min="0.01"
          step="0.01"
          placeholder="Amount"
          aria-label="Recurring amount"
           disabled={busy}
            value={recurringAmount}
          onChange={(e) =>
          setRecurringAmount(e.target.value)
        }
        required
      />

        <input
          type="text"
          placeholder="Category"
          aria-label="Recurring category"
           disabled={busy}
            value={recurringCategory}
          onChange={(e) =>
          setRecurringCategory(e.target.value)
        }
        required
      />

        <select
          aria-label="Recurring frequency"
           disabled={busy}
            value={recurringFrequency}
          onChange={(e) =>
          setRecurringFrequency(e.target.value)
        }
      >
        <option value="weekly">Weekly</option>
        <option value="monthly">Monthly</option>
        <option value="yearly">Yearly</option>
      </select>

        <input
          type="date"
          aria-label="Next due date"
           disabled={busy}
            value={recurringDueDate}
          onChange={(e) =>
          setRecurringDueDate(e.target.value)
        }
        required
      />

        <button
          type="submit" disabled={busy || recordsLoading || recordsFailed}
          className="primary-button"
      >
        Add Recurring Expense
        </button>
      </form>

      <div className="recurring-list">
        {recurringExpenses.length === 0 ? (
          <p className="recurring-empty">{recordsLoading ? "Loading recurring expenses…" : recordsFailed ? "Recurring expenses unavailable." : "No recurring expenses yet."}</p>
      ) : (
      recurringExpenses.map((expense) => (
        <div
          className={`recurring-card ${
            !expense.active ? "recurring-disabled" : ""
          }`}
          key={expense.id}
        >
          <div>
            <h3>{expense.description}</h3>

            <span className="category-badge">
              {expense.category}
            </span>

            {!expense.active && (
              <span className="recurring-status">
                Disabled
              </span>
            )}
          </div>

          <div className="recurring-details">
            <strong>
              ${Number(expense.amount).toFixed(2)}
            </strong>

            <span>{expense.frequency}</span>

            <span>
              Next: {formatDate(expense.next_due_date)}
            </span>

            <div className="recurring-actions">
              <button disabled={busy || recordsLoading || recordsFailed}
                aria-label={`${expense.active ? "Disable" : "Enable"} recurring expense: ${expense.description}`}
                onClick={() =>
                  handleRecurringToggle(expense)
                }
              >
                {expense.active ? "Disable" : "Enable"}
              </button>

              <button disabled={busy || recordsLoading || recordsFailed}
                className="delete-button"
                aria-label={`Delete recurring expense: ${expense.description}`}
                onClick={() =>
                  handleRecurringDelete(expense.id)
                }
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      ))
    )}
  </div>
</section>

      <section className="income-section">
        <h2>Income</h2>

        <form
          className="income-form"
          onSubmit={handleIncomeSubmit}
        >
          <input
            type="text"
            placeholder="Source"
            aria-label="Income source"
           disabled={busy}
            value={incomeSource}
            onChange={(e) => 
              setIncomeSource(e.target.value)
            }
            required
          />

          <input
            type="number"
            min="0.01"
            step="0.01"
            placeholder="Amount"
            aria-label="Income amount"
           disabled={busy}
            value={incomeAmount}
            onChange={(e) =>
              setIncomeAmount(e.target.value)
            }
            required
          />

          <input 
            type="text"
            placeholder="Category"
            aria-label="Income category"
           disabled={busy}
            value={incomeCategory}
            onChange={(e) =>
              setIncomeCategory(e.target.value)
            }
            required
          />

          <input 
            type="date"
            aria-label="Income date"
           disabled={busy}
            value={incomeDate}
            onChange={(e) =>
              setIncomeDate(e.target.value)
            }
            required
          />

          <button
            type="submit" disabled={busy || recordsLoading || recordsFailed}
            className="primary-button"
          >
            {editingIncomeId ? "Update Income" : "Add Income"}
          </button>
        </form>

        <div className="income-list">
          {income.length === 0 ? (
            <p className="income-empty">
              {recordsLoading ? "Loading income…" : recordsFailed ? "Income unavailable." : "No income recorded yet."}
            </p>
          ) : (
            income.map((item) => (
              <div 
                className="income-card" 
                key={item.id}
              >
                <div>
                  <h3>{item.source}</h3>

                  <span className="category-badge">{item.category}</span>
                </div>

                <div className="income-details">
                  <strong>${Number(item.amount).toFixed(2)}</strong>

                  <span>{formatDate(item.date)}</span>
                </div>

                <div className="income-actions">
                  <button disabled={busy || recordsLoading || recordsFailed} aria-label={`Edit income: ${item.source}`} onClick={() => handleIncomeEdit(item)}>Edit</button>
                  <button disabled={busy || recordsLoading || recordsFailed} className="delete-button"
                          aria-label={`Delete income: ${item.source}`} onClick={() => handleIncomeDelete(item.id)}>Delete</button>
                </div>
              </div>
            ))
          )}
        </div>
      </section>


      <div className="dashboard">
        <section className="form-section">

          <h2>{editingId ? "Edit Expense" : "Add Expense"}</h2>

          {formError && (
            <div className="form-error" role="alert">{formError}</div>
          )}

          <form onSubmit={handleSubmit} className="expense-form">
            <label htmlFor="description">Description</label> 
              <input
                id = "description"
                type="text"
                placeholder="Example: Groceries"
                disabled={busy}
            value={description}
                onChange={(e) => setDescription(e.target.value)}
                required
              />
            

            <label htmlFor="amount">Amount</label>
              <input
                id = "amount"
                type="number"
                step="0.01"
                placeholder="0.00"
                disabled={busy}
            value={amount}
                onChange={(e) => setAmount(e.target.value)}
                required
              />

            <label htmlFor="category">Category</label>
              <input
                id = "category"
                type="text"
                placeholder="Example: Food"
                disabled={busy}
            value={category}
                onChange={(e) => setCategory(e.target.value)}
                required
              />

            <label htmlFor="date">Date</label>
              <input
                id = "date"
                type="date"
                disabled={busy}
            value={date}
                onChange={(e) => setDate(e.target.value)}
                required
              />

            <button type="submit" disabled={busy || recordsLoading || recordsFailed} className="primary-button">
              {editingId ? "Update Expense" : "Add Expense"}
            </button>
          </form>
        </section>

        <section className="expenses-section">
          <h2>Expenses</h2>

          <div className="expense-controls"> 
            <label>
              Category
              <select 
                value ={categoryFilter} 
                onChange={(e) => setCategoryFilter(e.target.value)}
                >
                  {categories.map((cat) => (
                    <option key={cat} value={cat}>{cat}</option>
                  ))}
              </select>
            </label>

            <label>
              Sort By
              <select
                value={sortOrder}
                onChange={(e) => setSortOrder(e.target.value)}
              >
                <option value="newest">Newest</option>
                <option value="oldest">Oldest</option>
                <option value="highest">Highest Amount</option>
                <option value="lowest">Lowest Amount</option>
              </select>
            </label>
          </div>

          <div className="expense-list">
            {filteredExpenses.length === 0 ? (

              <div className="empty-state">
              <h3>{recordsLoading ? "Loading expenses…" : recordsFailed ? "Expenses unavailable" : expenses.length ? "No matching expenses" : "No expenses yet."}</h3>
              <p>{recordsLoading || recordsFailed ? "" : expenses.length ? "Try another category filter." : "Add your first expense using the form."}</p>
            </div>
            ) : (
              filteredExpenses.map((expense) => (
                <div className="expense-card" key={expense.id}>
                  <div>

                    <h3>{expense.description}</h3>
                    <span className="category-badge">{expense.category}</span>
                  </div>

                  <div className="expense-details">
                    <strong>${expense.amount}</strong>
                    <span className = "expense-date">{formatDate(expense.date)}</span>

                    <div className="expense-actions">
                      <button disabled={busy || recordsLoading || recordsFailed} aria-label={`Edit expense: ${expense.description}`} onClick={() => handleEdit(expense)}>Edit</button>
                    <button disabled={busy || recordsLoading || recordsFailed} className="delete-button" aria-label={`Delete expense: ${expense.description}`} onClick={() => handleDelete(expense.id)}>Delete</button>
                    </div>
                  </div>
                </div>
              ))
            )}    
          </div>
        </section>
      </div>
      </main>
    </div>
  );
}

export default App;
