export const formatCurrency = (amount) => {
  const value = Number(amount);

  if (value < 0) {
    return `-$${Math.abs(value).toFixed(2)}`;
  }

  return `$${value.toFixed(2)}`;
};


export const formatDate = (dateString) => {
  const [year, month, day] = dateString.split("T")[0].split("-");
  const date = new Date(Number(year), Number(month) - 1, Number(day));

  return date.toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
};



