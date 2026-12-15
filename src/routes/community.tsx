import { useQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, Heart, Search } from "lucide-react";
import { Brand } from "@/components/Brand";
import { Spinner } from "@/components/ui-basic";
import { Api, parseApiError } from "@/lib/api";

export const Route = createFileRoute("/community")({
  ssr: false,
  validateSearch: (search: Record<string, unknown>) => ({
    q: typeof search.q === "string" ? search.q.trim().slice(0, 100) : "",
    page: typeof search.page === "number" && Number.isSafeInteger(search.page) && search.page > 0
      ? search.page : 1,
  }),
  head: () => ({ meta: [{ title: "Community · Bookshelf" }] }),
  component: Community,
});

function Community() {
  const { q, page } = Route.useSearch();
  const navigate = Route.useNavigate();
  const result = useQuery({
    queryKey: ["community-libraries", q, page],
    queryFn: ({ signal }) => Api.communityLibraries(q, page, signal),
  });

  return (
    <div className="page">
      <header className="topbar">
        <Link to="/" className="brand-link"><Brand /></Link>
        <Link to="/" className="btn btn--sm">My library</Link>
      </header>
      <main className="page__main community-page">
        <header className="library-head">
          <h1>Community</h1>
        </header>
        <form key={q} className="community-search" role="search" onSubmit={(event) => {
          event.preventDefault();
          const name = String(new FormData(event.currentTarget).get("name") ?? "").trim();
          void navigate({ search: { q: name, page: 1 } });
        }}>
          <label className="sr-only" htmlFor="community-name">Library name</label>
          <input id="community-name" name="name" type="search" defaultValue={q}
            placeholder="Search by library name" maxLength={100} />
          <button className="btn btn--primary"><Search size={16} aria-hidden /> Search</button>
          {q && <Link className="btn btn--ghost" to="/community" search={{ q: "", page: 1 }}>Clear</Link>}
        </form>
        {result.isPending && <p className="state" role="status"><Spinner /> Loading libraries…</p>}
        {result.isError && (
          <div className="state state--error" role="alert">
            {parseApiError(result.error, "Could not load libraries.").message}
            <button className="btn btn--sm" onClick={() => void result.refetch()}>Try again</button>
          </div>
        )}
        {result.data && (
          <section aria-label="Libraries" aria-busy={result.isFetching}>
            {result.data.libraries.length ? (
              <ul className="community-list">
                {result.data.libraries.map(({ userId, name, totalBooks, likes }) => (
                  <li key={userId}>
                    <Link className="community-link" to="/library/$userId" params={{ userId }}>
                      <span className="community-link__name">{name}</span>
                      <span className="muted small">
                        {totalBooks.toLocaleString()} {totalBooks === 1 ? "book" : "books"}
                      </span>
                      <span className="community-link__likes small" aria-label={likes.toLocaleString() + " likes"}>
                        <Heart size={15} aria-hidden /> {likes.toLocaleString()}
                      </span>
                      <ArrowRight size={17} aria-hidden />
                    </Link>
                  </li>
                ))}
              </ul>
            ) : <p className="state">{q ? "No libraries match this search." : "No libraries on this page."}</p>}
            {(page > 1 || result.data.hasMore) && (
              <nav className="community-pagination" aria-label="Library pages">
                {page > 1 && <Link className="btn btn--sm" to="/community" search={{ q, page: page - 1 }}>Previous</Link>}
                <span className="small muted" aria-live="polite">Page {page}</span>
                {result.data.hasMore && <Link className="btn btn--sm" to="/community" search={{ q, page: page + 1 }}>Next</Link>}
              </nav>
            )}
          </section>
        )}
      </main>
    </div>
  );
}
