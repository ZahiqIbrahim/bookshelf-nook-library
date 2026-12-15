import { useEffect, useRef, useState } from "react";
import { BookOpen, ChevronLeft, ChevronRight } from "lucide-react";
import { authorsText, normalizeColor, yearText, type ShelfBook } from "@/lib/books";

export function Favorites({ books, onOpen }: { books: ShelfBook[]; onOpen: (book: ShelfBook) => void }) {
  const [activeId, setActiveId] = useState(books[0]?.id);
  const container = useRef<HTMLDivElement>(null);
  const selected = books.findIndex((book) => book.id === activeId);
  const index = selected >= 0 ? selected : 0;
  const active = books[index];

  useEffect(() => {
    if (!books.some((book) => book.id === activeId)) setActiveId(books[0]?.id);
  }, [activeId, books]);

  function moveTo(position: number) {
    const next = Math.max(0, Math.min(books.length - 1, position));
    setActiveId(books[next].id);
    const track = container.current;
    const item = track?.querySelector<HTMLElement>('[data-position="' + next + '"]');
    if (track && item) {
      track.scrollTo({ left: item.offsetLeft + item.offsetWidth / 2 - track.clientWidth / 2,
        behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" });
    }
  }

  if (!active) return null;

  return (
    <section className="favorites" aria-labelledby="favorites-heading">
      <header className="favorites__header">
        <div><p className="favorites__eyebrow">Your collection</p><h2 id="favorites-heading">Favorites</h2></div>
        <div className="favorites__controls">
          <button className="favorites__arrow" aria-label="Previous favorite" disabled={index === 0} onClick={() => moveTo(index - 1)}><ChevronLeft size={20} aria-hidden /></button>
          <button className="favorites__arrow" aria-label="Next favorite" disabled={index === books.length - 1} onClick={() => moveTo(index + 1)}><ChevronRight size={20} aria-hidden /></button>
        </div>
      </header>
      <div className="favorites__viewport" ref={container} role="region" aria-label="Favorite books"
        tabIndex={0}
        onKeyDown={(event) => {
          if (event.key === "ArrowRight" || event.key === "ArrowLeft") {
            event.preventDefault();
            moveTo(index + (event.key === "ArrowRight" ? 1 : -1));
          }
        }}
        onScroll={(event) => {
          const track = event.currentTarget;
          const center = track.scrollLeft + track.clientWidth / 2;
          const cards = Array.from(track.querySelectorAll<HTMLElement>("[data-position]"));
          const closest = cards.reduce((best, card) =>
            Math.abs(card.offsetLeft + card.offsetWidth / 2 - center) <
            Math.abs(best.offsetLeft + best.offsetWidth / 2 - center) ? card : best, cards[0]);
          if (closest) setActiveId(books[Number(closest.dataset.position)]?.id);
        }}>
        {books.map((book, position) => (
          <div className="favorites__item" data-position={position} key={book.id}>
            <button className={"favorites__cover" + (position === index ? " is-active" : position < index ? " is-left" : " is-right")}
              aria-label={(position === index ? "Open " : "Show ") + book.title}
              onClick={() => position === index ? onOpen(book) : moveTo(position)}>
              {book.coverUrl ? <img src={book.coverUrl} alt="" loading="lazy"
                onError={(event) => { event.currentTarget.hidden = true; }} /> : null}
              <span className="favorites__fallback" style={{ backgroundColor: normalizeColor(book.color) }}>
                <BookOpen size={24} aria-hidden /><span>{book.title}</span>
              </span>
            </button>
          </div>
        ))}
      </div>
      <div className="favorites__detail" aria-live="polite">
        <p className="favorites__count">{index + 1} / {books.length}</p>
        <h3>{active.title}</h3>
        <p className="favorites__author">{authorsText(active.authors)}{active.publishYear ? " · " + yearText(active.publishYear) : ""}</p>
        {active.favoriteQuote && <blockquote>“{active.favoriteQuote}”</blockquote>}
      </div>
    </section>
  );
}
