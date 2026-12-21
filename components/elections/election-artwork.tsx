export function ElectionArtwork({ office }: { office: string }) {
  const local = office.includes("LOCAL") || office.includes("COUNCIL") || office.includes("WARD");
  const state = office === "GOVERNOR" || office === "STATE_HOUSE_OF_ASSEMBLY";
  return (
    <svg className="election-artwork" viewBox="0 0 320 180" role="img" aria-label={local ? "Abstract municipal civic building" : state ? "Abstract state assembly building" : "Abstract Nigerian national civic architecture"}>
      <path className="art-sun" d="M250 24a30 30 0 1 1-1 0" />
      <path className="art-land" d="M0 139c55-24 96 8 151-11 66-23 107-3 169-20v72H0z" />
      {local ? (
        <>
          <path className="art-building" d="M53 127V73h44v54m15 0V54h88v73m15 0V81h52v46" />
          <path className="art-line" d="M70 91h12m51-15h14m16 0h14m58 24h14M0 140h320" />
        </>
      ) : state ? (
        <>
          <path className="art-building" d="M61 130V91h198v39M82 91l78-49 78 49M100 130v-24m40 24v-24m40 24v-24m40 24v-24" />
          <path className="art-line" d="M48 138h224M94 91h132" />
        </>
      ) : (
        <>
          <path className="art-building" d="M56 132V91h208v41M79 91l81-55 81 55M98 132V99m31 33V99m31 33V99m31 33V99m31 33V99" />
          <path className="art-line" d="M42 140h236M73 91h174M160 36V17m0 0 21 9" />
        </>
      )}
      <path className="art-stars" d="m31 33 3 7 7 3-7 3-3 7-3-7-7-3 7-3zm257 45 2 5 5 2-5 2-2 5-2-5-5-2 5-2z" />
    </svg>
  );
}
