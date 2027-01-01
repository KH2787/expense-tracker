export default function CategorySection({ categoryData, highestCategoryAmount }) {
  return (
    <section className="category-section">
        <h2>Spending by Category</h2>

        {categoryData.length === 0 ? (
          <p className="category-empty">Add expenses to view category spending.</p>
          ) : (
            <div className="category-list">
              {categoryData.map((item) => {
                const width = highestCategoryAmount > 0 ? (item.amount / highestCategoryAmount) * 100 : 0;

                return (
                  <div className="category-row" key={item.category}>
                    <div className="category-row-header">
                      <span>{item.category}</span>

                      <strong>${item.amount.toFixed(2)}</strong>
                    </div>

                    <div className="category-bar">
                      <div className="category-bar-fill" style={{ width: `${width}%` }}
                      />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
  );
}
