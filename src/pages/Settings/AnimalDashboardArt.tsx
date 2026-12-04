import { useId } from "react";

const palettes: Record<string, { fur: string; shade: string; cream: string; accent: string }> = {
  koala: { fur: "#9DAFB4", shade: "#61747B", cream: "#F1E9DB", accent: "#D98780" },
  kangaroo: { fur: "#C5885C", shade: "#84573E", cream: "#F4D7B5", accent: "#E9AD69" },
  bird: { fur: "#72A9B8", shade: "#3F7283", cream: "#F7E7C9", accent: "#E5A852" },
  bear: { fur: "#A97D5D", shade: "#6D4D3A", cream: "#F1D9BC", accent: "#D88F83" },
  beaver: { fur: "#A27754", shade: "#674831", cream: "#EBD3B1", accent: "#D69A61" },
  cockatoo: { fur: "#F0E8D8", shade: "#7C725F", cream: "#FFF9EC", accent: "#E5B84F" },
  echidna: { fur: "#B49973", shade: "#735B40", cream: "#F0DFC3", accent: "#D88B58" },
  dolphin: { fur: "#83B5C4", shade: "#487A8A", cream: "#E5F2F2", accent: "#8BCBCB" },
  sheep: { fur: "#E5E1D3", shade: "#807F73", cream: "#FFF9ED", accent: "#D49B8A" },
  platypus: { fur: "#9B8166", shade: "#66503D", cream: "#EAD6B9", accent: "#D5A45E" },
  wombat: { fur: "#A58C7B", shade: "#6D584C", cream: "#E8D9C9", accent: "#CC927B" },
  "toy-brick-person": { fur: "#4B83BA", shade: "#2E5B88", cream: "#F0C65C", accent: "#D96B58" }
};

export default function AnimalDashboardArt({ animal }: { animal: string }) {
  const gradientId = `animal-fur-${useId().replaceAll(":", "")}`;
  const colors = palettes[animal] ?? palettes.koala;
  const isKoala = animal === "koala";
  const isKangaroo = animal === "kangaroo";
  const isBear = animal === "bear";
  const isBeaver = animal === "beaver";
  const isWombat = animal === "wombat";
  const isSheep = animal === "sheep";
  const isBird = animal === "bird" || animal === "cockatoo";
  const isCockatoo = animal === "cockatoo";
  const isEchidna = animal === "echidna";
  const isPlatypus = animal === "platypus";
  const isDolphin = animal === "dolphin";
  const isToy = animal === "toy-brick-person";
  const horizontal = isDolphin || isPlatypus;

  if (isDolphin) {
    return (
      <svg className="animal-dashboard-art" viewBox="0 0 180 130" role="img" aria-label="Dolphin illustration" xmlns="http://www.w3.org/2000/svg">
        <defs><linearGradient id={gradientId} x1="0" y1="0" x2=".9" y2="1"><stop stopColor="#B6E0E7" /><stop offset="1" stopColor={colors.fur} /></linearGradient></defs>
        <ellipse cx="88" cy="111" rx="53" ry="7" fill="#365F6B" opacity=".12" />
        <path d="M25 68c20-24 46-35 77-28 18 4 30 15 38 30 9-7 17-17 24-29 2 21-7 37-23 48-23 16-57 20-86 9-17-6-29-16-30-30Z" fill={`url(#${gradientId})`} stroke={colors.shade} strokeWidth="3" strokeLinejoin="round" />
        <path d="M94 52 108 27l12 34M79 84l17 24-33-11M126 75l18 21-31-9" fill={colors.fur} stroke={colors.shade} strokeWidth="3" strokeLinejoin="round" />
        <path d="M31 70c-11 1-20 5-26 12 12 5 23 5 34 1" fill={colors.fur} stroke={colors.shade} strokeWidth="3" strokeLinejoin="round" />
        <path d="M52 80c18 12 39 15 61 10" fill="none" stroke={colors.cream} strokeWidth="10" strokeLinecap="round" />
        <circle cx="46" cy="62" r="3.5" fill="#304B56" /><path d="M38 69q7 6 14 1" fill="none" stroke={colors.shade} strokeWidth="2.5" strokeLinecap="round" />
      </svg>
    );
  }

  return (
    <svg className={`animal-dashboard-art${horizontal ? " is-horizontal" : ""}`} viewBox="0 0 150 170" role="img" aria-label={`${animal.replaceAll("-", " ")} illustration`} xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id={gradientId} x1="0" y1="0" x2=".8" y2="1">
          <stop stopColor={colors.cream} stopOpacity=".55" />
          <stop offset=".55" stopColor={colors.fur} />
          <stop offset="1" stopColor={colors.fur} />
        </linearGradient>
      </defs>
      {!isBird && !isToy && <ellipse cx="75" cy="157" rx="43" ry="6" fill={colors.shade} opacity=".12" />}

      {isToy ? (
        <>
          <ellipse cx="75" cy="157" rx="35" ry="6" fill={colors.shade} opacity=".13" />
          <path d="M57 23V15a18 18 0 0 1 36 0v8" fill={colors.cream} stroke={colors.shade} strokeWidth="3" />
          <rect x="45" y="26" width="60" height="45" rx="17" fill="#F2CC78" stroke={colors.shade} strokeWidth="3" />
          <circle cx="64" cy="46" r="3" fill="#3D5060" /><circle cx="86" cy="46" r="3" fill="#3D5060" />
          <path d="M65 56q10 9 20 0" fill="none" stroke="#9E6650" strokeWidth="2.5" strokeLinecap="round" />
          <path d="M41 79q0-7 8-7h52q8 0 8 7v39H41z" fill={colors.fur} stroke={colors.shade} strokeWidth="3" />
          <path d="M48 83v27m54-27v27" stroke={colors.cream} strokeWidth="4" opacity=".6" />
          <path d="m42 83-16 31m82-31 16 31" fill="none" stroke="#F2CC78" strokeWidth="12" strokeLinecap="round" />
          <path d="m54 118-4 27h19l6-22 6 22h19l-4-27" fill={colors.fur} stroke={colors.shade} strokeWidth="3" strokeLinejoin="round" />
          <path d="M48 146h23m9 0h23" stroke={colors.shade} strokeWidth="8" strokeLinecap="round" />
        </>
      ) : isBird ? (
        <>
          {isCockatoo && <path d="M57 37 48 13q12 1 20 19L72 8q11 9 10 27l12-15q7 14-1 26" fill={colors.accent} stroke={colors.shade} strokeWidth="2.5" strokeLinejoin="round" />}
          <path d="M45 80q-4-31 24-41 30 3 37 34 3 35-27 50-29-5-34-43Z" fill={`url(#fur-${animal})`} stroke={colors.shade} strokeWidth="3" />
          <path d="M55 78q-20-18-31-12 8 25 29 37m42-36q16 8 22 23" fill={colors.cream} stroke={colors.shade} strokeWidth="3" strokeLinejoin="round" />
          <path d="m99 56 23 8-22 10" fill={colors.accent} stroke={colors.shade} strokeWidth="3" strokeLinejoin="round" />
          <circle cx="88" cy="53" r="3" fill="#304B56" />
          <path d="M63 121v20m25-17v17m-34 1h17m11 0h17" fill="none" stroke={colors.accent} strokeWidth="4" strokeLinecap="round" />
          <path d="M54 91q17 13 34 3" fill="none" stroke={colors.fur} strokeWidth="7" strokeLinecap="round" />
        </>
      ) : isPlatypus ? (
        <>
          <path d="M28 93q1-33 33-39 31-5 56 15 16 13 8 33-11 23-55 22-41-1-42-31Z" fill={`url(#fur-${animal})`} stroke={colors.shade} strokeWidth="3" />
          <path d="M33 77q-19-8-25 3 9 14 34 13m78-2q21-5 24 5-9 12-30 10" fill={colors.accent} stroke={colors.shade} strokeWidth="3" strokeLinejoin="round" />
          <path d="M47 117v18m55-18v18m-67 1h18m42 0h18" fill="none" stroke={colors.shade} strokeWidth="6" strokeLinecap="round" />
          <circle cx="45" cy="74" r="3" fill="#304B56" />
          <path d="M54 99q21 7 41 0" fill="none" stroke={colors.cream} strokeWidth="8" strokeLinecap="round" />
        </>
      ) : (
        <>
          {isKangaroo && <path d="M58 48 50 8q-1-7 5-3l17 37m12 3 13-35q3-7 6 0l-5 42" fill={`url(#${gradientId})`} stroke={colors.shade} strokeWidth="3" strokeLinejoin="round" />}
          {isKoala && <><circle cx="37" cy="47" r="23" fill={colors.fur} stroke={colors.shade} strokeWidth="3" /><circle cx="113" cy="47" r="23" fill={colors.fur} stroke={colors.shade} strokeWidth="3" /><circle cx="37" cy="47" r="13" fill={colors.accent} opacity=".5" /><circle cx="113" cy="47" r="13" fill={colors.accent} opacity=".5" /></>}
          {isBear && <><circle cx="48" cy="41" r="15" fill={colors.fur} stroke={colors.shade} strokeWidth="3" /><circle cx="102" cy="41" r="15" fill={colors.fur} stroke={colors.shade} strokeWidth="3" /></>}
          {isWombat && <><ellipse cx="45" cy="48" rx="11" ry="16" fill={colors.fur} stroke={colors.shade} strokeWidth="3" /><ellipse cx="105" cy="48" rx="11" ry="16" fill={colors.fur} stroke={colors.shade} strokeWidth="3" /></>}
          {isEchidna && <path d="M37 67 29 34l20 19 3-32 15 31 14-36 7 37 23-25-9 42" fill={colors.cream} stroke={colors.shade} strokeWidth="2.5" strokeLinejoin="round" />}
          {isSheep && <g fill={colors.cream} stroke={colors.shade} strokeWidth="2.5">
            <circle cx="48" cy="67" r="18" /><circle cx="69" cy="56" r="20" /><circle cx="91" cy="62" r="19" />
            <circle cx="43" cy="88" r="16" /><circle cx="99" cy="88" r="16" /><circle cx="72" cy="98" r="20" />
          </g>}
          {isKangaroo && <path d="M51 74q1-32 25-32 28 2 31 37l-8 42q-20 11-44-2z" fill={`url(#${gradientId})`} stroke={colors.shade} strokeWidth="3" />}
          {!isKangaroo && <path d={isSheep ? "M46 85q1-21 27-23 26 2 31 24l-7 43q-22 13-46 0z" : "M42 78q0-35 33-38 34 4 37 39l-8 44q-24 17-53 0z"} fill={`url(#${gradientId})`} stroke={colors.shade} strokeWidth="3" />}
          <ellipse cx="75" cy={isKangaroo ? "55" : "57"} rx={isKangaroo ? "27" : "31"} ry={isKangaroo ? "29" : "30"} fill={`url(#${gradientId})`} stroke={colors.shade} strokeWidth="3" />
          {isKangaroo && <path d="M91 111q31 5 37 23-1 8-12 5l-26-13" fill="none" stroke={colors.shade} strokeWidth="7" strokeLinecap="round" />}
          {isKoala && <><circle cx="61" cy="47" r="2.7" fill="#304B56" /><circle cx="89" cy="47" r="2.7" fill="#304B56" /><ellipse cx="75" cy="57" rx="7" ry="11" fill={colors.shade} /><path d="M69 72q6 5 12 0" fill="none" stroke={colors.shade} strokeWidth="2.5" strokeLinecap="round" /></>}
          {isPlatypus && <path d="m91 58 37 9-34 11" fill={colors.accent} stroke={colors.shade} strokeWidth="3" strokeLinejoin="round" />}
          {(isBear || isWombat || isBeaver || isSheep || isEchidna || isKangaroo) && <><ellipse cx="75" cy="54" rx="22" ry="17" fill={colors.cream} opacity=".9" /><ellipse cx="75" cy="49" rx="4" ry="3" fill={colors.shade} /><path d="M68 58q7 6 14 0" fill="none" stroke={colors.shade} strokeWidth="2.5" strokeLinecap="round" /></>}
          {isBeaver && <path d="M106 108q21 8 24 25-14 6-27-5" fill={colors.accent} stroke={colors.shade} strokeWidth="3" strokeLinejoin="round" />}
          {isKangaroo && <path d="M62 88q13 19 28 0" fill="none" stroke={colors.cream} strokeWidth="9" strokeLinecap="round" />}
          {!isKangaroo && !isSheep && <path d="M44 103q30 14 59 0" fill="none" stroke={colors.cream} strokeWidth="11" strokeLinecap="round" opacity=".9" />}
          <path d="M48 91 41 108m61-17 7 17" fill="none" stroke={colors.fur} strokeWidth="10" strokeLinecap="round" />
          <path d="M56 117 53 147m39-30 5 30m-54 0h16m30 0h16" fill="none" stroke={colors.shade} strokeWidth="7" strokeLinecap="round" />
          {(isBear || isWombat || isBeaver || isSheep || isEchidna || isKangaroo) && <><circle cx="61" cy="45" r="2.7" fill="#304B56" /><circle cx="88" cy="45" r="2.7" fill="#304B56" /></>}
        </>
      )}
    </svg>
  );
}
