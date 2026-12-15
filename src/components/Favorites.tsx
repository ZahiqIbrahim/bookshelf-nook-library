import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type PointerEvent } from "react";
import { BookOpen, ChevronLeft, ChevronRight } from "lucide-react";
import { authorsText, normalizeColor, yearText, type ShelfBook } from "@/lib/books";

export function Favorites({ books, onOpen }: { books: ShelfBook[]; onOpen: (book: ShelfBook) => void }) {
  const [position, setPosition] = useState(0);
  const [dragging, setDragging] = useState(false);
  const [viewportHeight, setViewportHeight] = useState<number>();
  const drag = useRef<{ x: number; position: number; moved: boolean } | null>(null);
  const ignoreClick = useRef(false);
  const viewport = useRef<HTMLDivElement>(null);
  const bounded = Math.max(0, Math.min(position, books.length - 1));
  const index = Math.round(bounded);
  const active = books[index];

  useEffect(() => {
    setPosition((current) => Math.max(0, Math.min(current, books.length - 1)));
  }, [books.length]);

  useLayoutEffect(() => {
    const item = viewport.current?.querySelector<HTMLElement>('[data-active="true"]');
    if (!item) return;
    const measure = () => setViewportHeight(item.offsetHeight + 104);
    const observer = new ResizeObserver(measure);
    observer.observe(item);
    measure();
    return () => observer.disconnect();
  }, [active?.id, active?.favoriteQuote]);

  function moveTo(next: number) {
    setPosition(Math.max(0, Math.min(books.length - 1, next)));
  }

  function startDrag(event: PointerEvent<HTMLDivElement>) {
    if (event.pointerType === "mouse" && event.button !== 0 && event.button !== 2) return;
    drag.current = { x: event.clientX, position: bounded, moved: false };
    ignoreClick.current = false;
    (event.target as HTMLElement).setPointerCapture(event.pointerId);
    setDragging(true);
  }

  function moveDrag(event: PointerEvent<HTMLDivElement>) {
    if (!drag.current) return;
    const distance = event.clientX - drag.current.x;
    if (Math.abs(distance) > 4) drag.current.moved = true;
    const width = viewport.current?.querySelector<HTMLElement>(".favorites__item")?.offsetWidth ?? 180;
    const spacing = width * 1.1;
    moveTo(drag.current.position - distance / spacing);
  }

  function endDrag(event: PointerEvent<HTMLDivElement>) {
    if (!drag.current) return;
    ignoreClick.current = drag.current.moved || event.button === 2;
    drag.current = null;
    setDragging(false);
  }

  if (!active) return null;

  return (
    <section className="favorites" aria-labelledby="favorites-heading">
      <h2 id="favorites-heading" className="favorites__heading">Favorites</h2>
      <div className={"favorites__viewport" + (dragging ? " is-dragging" : "")} ref={viewport}
        style={viewportHeight ? { height: viewportHeight } : undefined}
        role="region" aria-label="Favorite books. Drag to browse or use arrow keys." tabIndex={0}
        onContextMenu={(event) => event.preventDefault()}
        onPointerDown={startDrag} onPointerMove={moveDrag} onPointerUp={endDrag}
        onPointerCancel={endDrag}
        onKeyDown={(event) => {
          if (event.key === "ArrowRight" || event.key === "ArrowLeft") {
            event.preventDefault();
            moveTo(index + (event.key === "ArrowRight" ? 1 : -1));
          }
        }}>
        {books.map((book, cardIndex) => {
          const offset = cardIndex - bounded;
          const distance = Math.abs(offset);
          const opacity = Math.max(0, Math.min(1, (1.5 - distance) * 6));
          const style = {
            "--shift": (offset * 110 - 50) + "%",
            "--tilt": Math.max(-1.5, Math.min(1.5, offset)) * -60 + "deg",
            "--scale": 1 - Math.min(distance, 1) * .18,
            "--visibility": opacity,
            zIndex: Math.max(1, 10 - Math.round(distance * 3)),
            pointerEvents: opacity > .05 ? "auto" : "none",
          } as CSSProperties;
          return (
            <div className="favorites__item" key={book.id} style={style} data-active={cardIndex === index}
              aria-hidden={cardIndex !== index}>
              <button className="favorites__cover" tabIndex={cardIndex === index ? 0 : -1}
                aria-label={(cardIndex === index ? "Open " : "Show ") + book.title}
                onClick={() => {
                  if (ignoreClick.current) { ignoreClick.current = false; return; }
                  if (cardIndex === index) onOpen(book);
                  else moveTo(cardIndex);
                }}>
                {book.coverUrl ? <img src={book.coverUrl} alt="" draggable={false}
                  onError={(event) => { event.currentTarget.hidden = true; }} /> : null}
                <span className="favorites__fallback" style={{ backgroundColor: normalizeColor(book.color) }}>
                  <BookOpen size={24} aria-hidden /><span>{book.title}</span>
                </span>
              </button>
              <div className="favorites__detail">
                <h3>{book.title}</h3>
                <p className="favorites__author">{authorsText(book.authors)}{book.publishYear ? " · " + yearText(book.publishYear) : ""}</p>
                {book.favoriteQuote && <blockquote>“{book.favoriteQuote}”</blockquote>}
              </div>
            </div>
          );
        })}
      </div>
      <p className="sr-only" aria-live="polite">{active.title} by {authorsText(active.authors)}</p>
      <nav className="favorites__controls" aria-label="Browse favorites">
        <button className="favorites__arrow" aria-label="Previous favorite" disabled={index === 0} onClick={() => moveTo(index - 1)}><ChevronLeft size={20} aria-hidden /></button>
        <span className="favorites__count">{index + 1} / {books.length}</span>
        <button className="favorites__arrow" aria-label="Next favorite" disabled={index === books.length - 1} onClick={() => moveTo(index + 1)}><ChevronRight size={20} aria-hidden /></button>
      </nav>
    </section>
  );
}
