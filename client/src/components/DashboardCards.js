function DashboardCards({ stats }) {
  const cards = [
    {
      title: "Total Students",
      value: stats?.students ?? 520,
      icon: "◉",
      color: "blue",
      sub: "Enrolled this semester",
      trend: "+12 this month",
    },
    {
      title: "Faculty Members",
      value: stats?.faculty ?? 45,
      icon: "◎",
      color: "green",
      sub: "Across all departments",
      trend: "3 departments",
    },
    {
      title: "Active Courses",
      value: stats?.courses ?? 28,
      icon: "◇",
      color: "amber",
      sub: "Active this term",
      trend: "Semester ongoing",
    },
    {
      title: "Departments",
      value: stats?.departments ?? 6,
      icon: "⊞",
      color: "purple",
      sub: "Campus branches",
      trend: "All active",
    },
  ];

  return (
    <div className="card-grid">
      {cards.map((card) => (
        <article className={`stat-card ${card.color}`} key={card.title}>
          <span className="stat-icon" style={{ fontSize: "16px", color: "var(--gray-300)", marginBottom: "2px" }}>
            {card.icon}
          </span>
          <span className="stat-label">{card.title}</span>
          <span className="stat-value">{card.value.toLocaleString("en-IN")}</span>
          <span className="stat-sub">{card.sub}</span>
        </article>
      ))}
    </div>
  );
}

export default DashboardCards;