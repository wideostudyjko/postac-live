/* USTAWIENIA STRONY
   Edytuj tylko ten plik. Plik index.html możesz nadpisywać bez wpisywania adresów od nowa.
   Zachowaj cudzysłowy, przecinki na końcu linii i nawiasy klamrowe. */
window.APP_CONFIG = {

  /* Serwer na Renderze (wpisz swój adres, bez ukośnika na końcu) */
  server: "wss://postac-live-server.onrender.com",   // np. "wss://twoj-serwer.onrender.com"
  tts: "https://postac-live-server.onrender.com/tts",      // np. "https://twoj-serwer.onrender.com/tts"

  /* Muzyka w tle i piosenki (tylko własne lub z licencją). Nazwy plików z tego samego folderu co index.html */
  music: "muzyka.mp3",        // np. "muzyka.mp3"
  songs: ["piosenka1.mp3", "piosenka2.mp3"],        // np. ["piosenka1.mp3", "piosenka2.mp3"]
  songStart: 0,     // od której sekundy zaczynać piosenkę

  /* Gadanie, gdy nikt nie pisze (w sekundach). Rzadziej = mniej powtarzalnie */
  idleMin: 10,
  idleMax: 25,

  /* Usta za późno za napisem: zwiększ (np. 2). Za wcześnie: zmniejsz (np. 1) */
  talkSkip: 1.5,

  /* Progi prezentów w monetach: od mediumFrom taniec, od bigFrom piosenka */
  mediumFrom: 5,
  bigFrom: 100,

  /* Cennik na ekranie: top = wysokość w % ekranu, side = "left" albo "right" */
  menu: true,
  menuTop: 18,
  menuSide: "left",

  /* Choinka celów */
  tree: {
    enabled: true,
    startGoal: 120,        // punkty na pierwszą choinkę
    targetMinutes: 30,     // docelowy czas jednej choinki (cel sam się dopasuje do widzów)
    minRoundMinutes: 15,   // najszybciej w tyle minut choinka może się ubrać, nawet przy wielu prezentach
    pointsPerLike: 0.1,    // 10 tapów = 1 punkt
    followPoints: 3,
    commentPoints: 0.3,
    giftCapPct: 0.4,       // jeden prezent daje maksymalnie tyle % celu
    top: 30,               // wysokość choinki w % ekranu
    size: 42,              // szerokość choinki w % ekranu (max ok. 210 px)
    side: "right"          // "right" albo "left"
  }
};
