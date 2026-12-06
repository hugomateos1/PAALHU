// Spice guide: the scale used by the menu (spiceLevel 0 to 5), from format.js.
import Page from '../components/Page.jsx';
import { SPICE_LEVELS, spiceSymbols } from '../format.js';

export default function SpiceGuide() {
  return (
    <Page title="Spice guide 🔥" docTitle="Spice guide | PAALHU">
      <p>The symbol next to each dish on the menu shows how hot it comes from our kitchen.</p>
      <p>Every dish can still be cooked to the heat you like. Just tell us the level (1 to 5) when you order.</p>
      <table className="picante">
        <caption>OUR LEVELS OF HEAT</caption>
        <thead><tr><th>Level</th><th>Heat</th><th>Name</th><th>What to expect</th></tr></thead>
        <tbody>
          {SPICE_LEVELS.map(({ level, name, expect }) => (
            <tr key={level}>
              <th>{level}</th>
              <td className="spice">{spiceSymbols(level)}</td>
              <td>{name}</td>
              <td>{expect}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </Page>
  );
}
