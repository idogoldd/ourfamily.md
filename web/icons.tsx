const paths = {
  calendar:
    "M5 5h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2zM7 3v4M17 3v4M3 10h18M7 14h3M14 17h3",
  sources:
    "M5 3h10l4 4v13a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1zM14 3v5h5M8 12h7M8 16h5",

  map: "M3 19V9h5v10zM16 19V9h5v10zM10 3h4v4h-4zM5 9V7h14v2M12 9v7",
  people:
    "M2 21v-2a5 5 0 0 1 5-5h4a5 5 0 0 1 5 5v2M13 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0M16 4q6 3 0 7M18 15q4 1 4 6",
  book: "M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14",
  plus: "M12 4v16M4 12h16",
  minus: "M4 12h16",
  fit: "M9 3H3v6M15 3h6v6M3 15v6h6M21 15v6h-6",
  close: "M5 5l14 14M5 19L19 5",
  print: "M6 9V3h12v6M6 17H2V9h20v8h-4M6 14h12v7H6z",
  save: "M12 2v13M6 9l6 6 6-6M3 15v6h18v-6",
  lock: "M5 10h14v11H5zM8 10V7a4 4 0 1 1 8 0v3M12 14v3",
  undo: "M3 4v7h7M3 11Q16-2 21 12Q23 19 14 21",
  globe:
    "M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M2 12h20M12 2C5 6 5 18 12 22 19 18 19 6 12 2",
  edit: "M3 17l14-14 4 4-14 14H3zM14 6l4 4",
  back: "M21 12H3M10 5l-7 7 7 7",
  more: "M8 5l7 7-7 7",
  language:
    "M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0 M3 12h18 M12 3C6 8 6 16 12 21C18 16 18 8 12 3",
};
export function Icon({ name }: { name: keyof typeof paths }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={paths[name]} />
    </svg>
  );
}
