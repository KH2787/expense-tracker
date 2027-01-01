export default function BudgetSection({ budgetMonth, busy, budgetSaving, setBudgetLoading, setBudgetAmount, setBudgetMonth, budgetLoading, budgetFailed, budgetAmount, handleBudgetSave, recordsLoading, recordsFailed, budget, monthlySpent, remainingBudget, budgetPercent, progressPercent }) {
  return (
    <section className="budget-section">
        <div className="budget-header">
          <h2>Monthly Budget</h2>

          <input
          type="month"
           disabled={busy || budgetSaving}
          aria-label="Budget month"
           value={budgetMonth}
          onChange={(e) => { setBudgetLoading(true); setBudgetAmount(""); setBudgetMonth(e.target.value); }}
          /> 
        </div>

        {budgetLoading && <p role="status">Loading budget…</p>}
        {budgetFailed && <p role="alert">Budget unavailable. Refresh records to retry.</p>}
        <div className="budget-input">
          <input
            type="number"
            min="0"
            step="0.01"
            placeholder="Monthly budget"
            aria-label="Monthly budget amount"
            disabled={busy || budgetLoading || budgetFailed}
           value={budgetAmount}
            onChange={(e) => setBudgetAmount(e.target.value)}
          />

          <button onClick={handleBudgetSave} disabled={busy || recordsLoading || recordsFailed || budgetFailed || budgetLoading || budgetSaving} className="primary-button">Save Budget</button>
        </div>

        {budget > 0 && (
          <div className="budget-summary">
            <div className="budget-stats">
              <p>Spent: <strong>${monthlySpent.toFixed(2)}</strong></p>

              <p>Remaining:{" "}<strong>${remainingBudget.toFixed(2)}</strong></p>

              <p>Used: <strong>{budgetPercent.toFixed(1)}%</strong></p>
          </div>

          <div className="budget-progress">
            <div className={`budget-progress-fill ${
              budgetPercent >= 100
                ? "over-budget"
                : budgetPercent >= 80
                ? "near-budget"
                : ""
            }`}
            style={{ width: `${progressPercent}%` }}
          />
        </div>

        {budgetPercent > 100 && (
          <p className="budget-warning over">
            Budget exceeded by $
            {Math.abs(remainingBudget).toFixed(2)}
          </p>
        )}

        {budgetPercent >= 80 &&  budgetPercent <= 100 && (
          <p className="budget-warning near">
            {budgetPercent === 100 ? "You have reached your monthly budget." : "You are approaching your monthly budget."}
          </p>
        )}
      </div>
    )}
      </section>
  );
}
