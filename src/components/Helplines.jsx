const LIST = [
  ["112", "Emergency", "आपातकाल"], ["101", "Fire", "फायर"], ["108", "Ambulance", "एम्बुलेंस"],
  ["1912", "Electricity", "बिजली"], ["1076", "UP CM Helpline", "मुख्यमंत्री हेल्पलाइन"],
];

export default function Helplines({ language }) {
  const hi = language === "hi";
  return (
    <section className="helplines">
      <h3>{hi ? "आपातकालीन नंबर" : "Emergency helplines"}</h3>
      <div>
        {LIST.map(([number, en, hindi]) => (
          <a key={number} href={`tel:${number}`}><strong>📞 {number}</strong><span>{hi ? hindi : en}</span></a>
        ))}
      </div>
    </section>
  );
}
