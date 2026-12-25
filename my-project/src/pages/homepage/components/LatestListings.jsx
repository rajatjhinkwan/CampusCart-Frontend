import useSWR from "swr";
import { Link } from "react-router-dom";
import { ArrowRight, PackageOpen, ImageOff, MapPin, Star } from "lucide-react";
import axios from "../../../lib/axios";
import Skeleton from "../../../components/Skeleton";

async function loadFeed(url) {
  const { data } = await axios.get(url, { timeout: 12000 });
  const rows = data.products ?? data.data ?? data.rooms;
  if (!Array.isArray(rows)) throw new Error("Invalid feed");
  return rows
    .slice()
    .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt))
    .slice(0, 8);
}

function locationLabel(value) {
  if (typeof value === "string" && value.startsWith("{")) {
    try {
      value = JSON.parse(value);
    } catch {
      return "";
    }
  }
  return typeof value === "string" ? value : value?.city || value?.area || "";
}

function Listing({ item, rooms }) {
  const photo = item.image || item.images?.[0];
  const src = typeof photo === "string" ? photo : photo?.url;
  const amount = rooms ? item.rent : item.price;
  const seller = item.user || item.seller || item.postedBy;
  const rating = seller?.rating ?? item.rating;
  const place = locationLabel(item.location);
  return (
    <Link
      className="market-card"
      to={`/${rooms ? "rooms" : "product"}/${item._id}`}
    >
      <div>
        <ImageOff aria-hidden="true" />
        {src && (
          <img
            src={src}
            loading="lazy"
            decoding="async"
            alt=""
            onError={(e) => {
              e.currentTarget.hidden = true;
            }}
          />
        )}
      </div>
      <strong>
        {amount != null &&
          `₹${Number(amount).toLocaleString("en-IN")}${rooms ? "/month" : ""}`}
      </strong>
      <h3>{item.title}</h3>
      {place && (
        <span>
          <MapPin size={15} />
          {place}
        </span>
      )}
      <span>
        {seller?.name || "Seller"} <Star size={14} />
        {typeof rating === "object"
          ? (rating?.average ?? "New")
          : (rating ?? "New")}
      </span>
    </Link>
  );
}

function Feed({ feed, rooms = false }) {
  if (!feed.data?.length) return null;
  return (
    <section className="market-section">
      <div className="market-heading">
        <h2>{rooms ? "Rooms & flats" : "Latest products"}</h2>
        <Link to={`/browse?tab=${rooms ? "Rooms" : "Products"}`}>
          View all <ArrowRight size={18} />
        </Link>
      </div>
      <div className="market-list">
        {feed.data.map((item) => (
          <Listing key={item._id} item={item} rooms={rooms} />
        ))}
      </div>
    </section>
  );
}

export default function LatestListings() {
  const products = useSWR(
    "/api/products?limit=8&sort=createdAt_desc",
    loadFeed,
    { shouldRetryOnError: false },
  );
  const rooms = useSWR("/api/rooms?page=1&limit=8", loadFeed, {
    shouldRetryOnError: false,
  });
  const failed = [products, rooms].filter((feed) => feed.error && !feed.data);
  const pending = products.isLoading || rooms.isLoading;
  return (
    <>
      <Feed feed={products} />
      <Feed feed={rooms} rooms />
      {pending && (
        <div
          className="market-section"
          role="status"
          aria-label="Loading listings"
        >
          <Skeleton width="100%" height="112px" />
        </div>
      )}
      {!pending &&
        (failed.length > 0 ||
          (!products.data?.length && !rooms.data?.length)) && (
          <section className="market-callout">
            <PackageOpen size={32} />
            {failed.length ? (
              <>
                <div role="status">
                  <h2>Some listings are unavailable</h2>
                  <p>Try again to refresh the marketplace.</p>
                </div>
                <button onClick={() => failed.forEach((feed) => feed.mutate())}>
                  Retry
                </button>
              </>
            ) : (
              <>
                <div>
                  <h2>Looking for something specific?</h2>
                  <p>
                    No products or rooms listed yet. Post a request so others
                    can reach you.
                  </p>
                </div>
                <Link to="/requests/create">
                  Post a request <ArrowRight size={17} />
                </Link>
              </>
            )}
          </section>
        )}
    </>
  );
}
