// Home page: who we are, opening hours, location, and the published reviews (GET /api/reviews).
// Each section is a <details>: only its title shows until it is clicked.
import Page from '../components/Page.jsx';
import { ListStatus } from '../components/Status.jsx';
import { useFetch } from '../hooks/useFetch.js';

const HOURS = [
  ['Monday', '13:00 – 16:00', 'Closed'],
  ['Tuesday', '13:00 – 16:00', '20:00 – 23:30'],
  ['Wednesday', '13:00 – 16:00', '20:00 – 23:30'],
  ['Thursday', '13:00 – 16:00', '20:00 – 23:30'],
  ['Friday', '13:00 – 16:00', '20:00 – 00:00'],
  ['Saturday', '13:00 – 16:30', '20:00 – 00:00'],
  ['Sunday', '13:00 – 16:30', '20:00 – 23:00'],
];

export default function Home() {
  return (
    <Page
      title="PAALHU"
      docTitle="PAALHU — Indian Restaurant"
      lema="Authentic Indian cuisine — Calle de Pirineos 55, Madrid"
      intro={<><p>Est. 2011 &nbsp;·&nbsp; Run by the Nahasapeemapetilon family</p><p>🌶️ 🔥 🌶️</p></>}
    >
      <p className="bienvenida"><em>Welcome to our table.</em></p>

      <section id="about-us">
        <details>
          <summary><h2>About us</h2></summary>
          <div className="fotos">
            <img src="/img/paalhu-family.jpeg" alt="Two members of the Nahasapeemapetilon family at a table of PAALHU." />
            <img src="/img/paalhu-dining-room.jpeg" alt="The PAALHU dining room." />
          </div>
          <h3>Who we are</h3>
          <p>We are the <strong>Nahasapeemapetilon</strong> family, and PAALHU is our kitchen opened up to the neighbourhood. Our father is in charge of the stoves, our mother welcomes every guest, and the family runs a small team of nine people.</p>
          <h3>How PAALHU started</h3>
          <p>Our parents grew up in Kolkata, West Bengal. After arriving in Madrid in 2004, they began cooking traditional recipes for friends at home. In 2011, they opened PAALHU at Calle de Pirineos 55.</p>
          <h3>What makes us different</h3>
          <ul>
            <li>Homemade spice blends.</li>
            <li>Naan and breads baked to order.</li>
            <li>Mild, medium and hot spice levels.</li>
            <li>Vegetarian and vegan dishes.</li>
            <li>Takeaway and home delivery available.</li>
          </ul>
        </details>
      </section>

      <section id="opening-hours">
        <details>
          <summary><h2>Opening hours</h2></summary>
          <table>
            <thead><tr><th>Day</th><th>Lunch</th><th>Dinner</th></tr></thead>
            <tbody>
              {HOURS.map(([day, lunch, dinner]) => (
                <tr key={day}><th>{day}</th><td>{lunch}</td><td>{dinner}</td></tr>
              ))}
            </tbody>
          </table>
        </details>
      </section>

      <section id="location">
        <details>
          <summary><h2>Location and contact</h2></summary>
          <h3>Address</h3>
          <address>PAALHU<br />Calle de Pirineos 55<br />28039 Madrid<br />Spain</address>
          <h3>Contact</h3>
          <ul>
            <li>Bookings, takeaway and delivery: <a href="tel:+34627410935">+34 627 41 09 35</a></li>
            <li>Email: <a href="mailto:owners@paalhu.es">owners@paalhu.es</a></li>
          </ul>
          <p>Book a table on this website, by phone or by email.</p>
          <h3>How to get here</h3>
          <p>The nearest metro station is <strong>Francos Rodríguez</strong> (line 7), a five-minute walk away. Bus lines <strong>44, 127 and 128</strong> stop in front of the door.</p>
        </details>
      </section>

      <Reviews />
    </Page>
  );
}

// Only published reviews come back to visitors (the API filters them; staff would see all).
function Reviews() {
  const { data, loading, errors } = useFetch('/reviews');
  const reviews = (data ?? []).filter(review => review.published);
  return (
    <section id="reviews">
      <details>
        <summary><h2>What our guests say</h2></summary>
        <ListStatus loading={loading} errors={errors} empty={data !== null && reviews.length === 0}
                    what="the reviews" emptyText="No reviews yet. Come and be the first!" />
        <ul className="reviews">
          {reviews.map(review => (
            <li key={review.id}>
              <span className="stars" aria-label={`${review.rating} out of 5`}>
                {'★'.repeat(review.rating)}{'☆'.repeat(5 - review.rating)}
              </span>
              <blockquote>{review.comment}</blockquote>
              <p className="author">— {review.author}</p>
            </li>
          ))}
        </ul>
      </details>
    </section>
  );
}
