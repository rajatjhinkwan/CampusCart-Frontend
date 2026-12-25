import { Box } from "lucide-react";
import { Link } from "react-router-dom";

const groups = {
  "For users": [
    "How to buy",
    "How to sell",
    "Safety tips",
    "Pricing guide",
    "Success stories",
  ],
  Categories: ["Products", "Rooms", "Services", "Jobs", "Transport"],
  Company: ["About", "Careers", "Press", "Blog", "Contact"],
  Support: [
    "Help",
    "Community guidelines",
    "Report issue",
    "Privacy policy",
    "Terms of service",
    "Cookie policy",
  ],
};

export default function Footer() {
  return (
    <footer className="site-footer">
      <div>
        <section>
          <Link to="/">
            <Box size={24} /> Society Connect
          </Link>
          <p>
            Buy and sell locally, find a room or connect with people around
            campus.
          </p>
          <p>© {new Date().getFullYear()} Society Connect</p>
        </section>
        {Object.entries(groups).map(([title, links]) => (
          <div key={title}>
            <h3>{title}</h3>
            {links.map((label) => (
              <Link
                key={label}
                to={
                  title === "Categories"
                    ? `/browse?tab=${label}`
                    : `/${label.toLowerCase().replaceAll(" ", "-")}`
                }
              >
                {label}
              </Link>
            ))}
          </div>
        ))}
      </div>
    </footer>
  );
}
