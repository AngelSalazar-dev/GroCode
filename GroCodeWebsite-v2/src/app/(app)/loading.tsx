export default function AppLoading() {
  return (
    <main className="page" aria-busy="true" aria-label="Loading">
      <div className="grid-cols">
        <aside className="aside-l">
          <div className="side-nav">
            {[0, 1, 2, 3, 4, 5].map((i) => (
              <div key={i} className="sk sk-nav" />
            ))}
          </div>
        </aside>

        <div>
          <div className="sk sk-composer" />
          <div className="sk sk-tabs" />
          {[0, 1, 2].map((i) => (
            <div key={i} className="sk sk-post" />
          ))}
        </div>

        <aside className="aside-r">
          <div className="sk sk-card" />
          <div className="sk sk-card" />
        </aside>
      </div>
    </main>
  );
}
