import { GraduationCap, Search } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";

export default function MarketplaceHero() {
  const navigate = useNavigate();
  function search(event) {
    event.preventDefault();
    const query = new FormData(event.currentTarget).get("q").trim();
    navigate(
      `/browse?tab=Products${query ? `&q=${encodeURIComponent(query)}` : ""}`,
    );
  }
  return (
    <section className="campus-hero">
      <img
        className="campus-art"
        src="/campus.webp"
        fetchPriority="high"
        alt=""
      />
      <div className="campus-copy">
        <span className="campus-label">
          <GraduationCap size={19} /> Student marketplace
        </span>
        <h1>
          Your campus,
          <br />
          <span>connected.</span>
        </h1>
        <p>Buy, sell, find rooms and discover opportunities near you.</p>
        <form role="search" onSubmit={search}>
          <Search size={21} />
          <input
            name="q"
            type="search"
            aria-label="Search products"
            maxLength={80}
            placeholder="Search products…"
          />
          <button>Search</button>
        </form>
        <div className="suggestions">
          Explore:{" "}
          {["Textbooks", "Laptops", "Bicycles", "Furniture"].map((term) => (
            <Link key={term} to={`/browse?tab=Products&q=${term}`}>
              {term}
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
