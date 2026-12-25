import { Link } from "react-router-dom";
import { ArrowRight, ArrowUpRight } from "lucide-react";

const categories = [
  ["Products", "Buy & sell"],
  ["Rooms", "Flats & PGs"],
  ["Services", "Local help"],
  ["Jobs", "Work & internships"],
  ["Transport", "Rides & rentals"],
];

export default function Categories() {
  return (
    <section className="market-section">
      <div className="market-heading">
        <h2>Explore categories</h2>
        <Link to="/browse">
          Browse all <ArrowRight size={18} />
        </Link>
      </div>
      <div className="market-grid">
        {categories.map(([name, detail], index) => (
          <Link key={name} to={`/browse?tab=${name}`} className="market-tile">
            <strong>{name}</strong>
            <span>{detail}</span>
            <ArrowUpRight size={19} />
            <i
              aria-hidden="true"
              style={{
                backgroundImage: `url("${import.meta.env.BASE_URL}categories.webp")`,
                backgroundPosition: `${(index % 3) * 50}% ${index < 3 ? 0 : 100}%`,
              }}
            />
          </Link>
        ))}
      </div>
    </section>
  );
}
