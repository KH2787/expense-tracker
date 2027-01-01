import { formatCurrency } from "../utils/formatters";
export default function DashboardSummary({ recordsLoading, totalIncome, totalSpent, netBalance, averageExpense }) {
  return (
    <section className="summary-grid" aria-busy={recordsLoading}>
        <div  className="summary-card">
          <p>Total Income</p>
          <h2>{formatCurrency(totalIncome)}</h2> 
        </div>

        <div className="summary-card">
          <p>Total Expenses</p>
          <h2>{formatCurrency(totalSpent)}</h2>
        </div>

        <div className = "summary-card">
          <p>Net Balance</p>
          <h2 className={netBalance < 0 ? "negative-balance" : ""}>
            {formatCurrency(netBalance)}
            </h2>
          </div>
          
        <div className="summary-card">
          <p>Average Expense</p>
          <h2>${averageExpense.toFixed(2)}</h2>
        </div>
      </section>
  );
}
