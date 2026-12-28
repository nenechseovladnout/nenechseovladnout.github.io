const najdi = (vyber) => document.querySelector(vyber);
const zdroj = (n) => `<sup><a href="#zdroj-${n}" aria-label="zdroj ${n}">${n}</a></sup>`;
const klidnyRezim = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- Situace: přepínání záložek ---------- */
{
  const zalozky = [...document.querySelectorAll('.zalozky button')];

  const ukaz = (index) => zalozky.forEach((zalozka, i) => {
    zalozka.setAttribute('aria-selected', i === index);
    zalozka.tabIndex = i === index ? 0 : -1;
    document.getElementById(zalozka.getAttribute('aria-controls')).hidden = i !== index;
  });

  zalozky.forEach((zalozka, i) => {
    zalozka.addEventListener('click', () => ukaz(i));
    zalozka.addEventListener('keydown', (e) => {
      const posun = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
      if (!posun) return;
      const dalsi = (i + posun + zalozky.length) % zalozky.length;
      ukaz(dalsi);
      zalozky[dalsi].focus();
    });
  });
  ukaz(0);
}

/* ---------- Dýchání: 6 kol po 10 sekundách ---------- */
{
  const KOL = 6;
  const DELKA_KOLA = 10000;
  const klubko = najdi('#klubko');
  const faze = najdi('#faze');
  const tlacitko = najdi('#dychat');
  const kroky = [...najdi('#kroky').children];
  najdi('#kola').innerHTML = '<i></i>'.repeat(KOL);
  const kola = [...najdi('#kola').children];

  let zacatek = 0;       // čas spuštění, 0 = cvičení neběží
  let zamotani = 1;      // 1 = zamotané klubko, 0 = kruh
  let krok = -1;
  let snimek = 0;

  const plynule = (x) => x * x * (3 - 2 * x);

  const nakresli = (z, velikost, otoceni) => {
    const r = (172 - 38 * z) * velikost;
    let cesta = '';
    for (let i = 0; i <= 420; i++) {
      const t = (i / 420) * 2 * Math.PI;
      const x = r * ((1 - 0.55 * z) * Math.cos(t) + z * (0.42 * Math.cos(4 * t - otoceni) + 0.34 * Math.cos(7 * t + otoceni + 1) + 0.26 * Math.cos(11 * t - 1.7 * otoceni)));
      const y = r * ((1 - 0.55 * z) * Math.sin(t) + z * (-0.42 * Math.sin(4 * t - otoceni) + 0.34 * Math.sin(7 * t + otoceni + 1) - 0.26 * Math.sin(11 * t - 1.7 * otoceni)));
      cesta += `${i ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`;
    }
    klubko.setAttribute('d', `${cesta}Z`);
  };

  const nastavKrok = (n, text) => {
    if (n === krok) return;
    krok = n;
    faze.textContent = text;
    kroky.forEach((prvek, i) => prvek.classList.toggle('ted', i === n));
  };
  const nastavKola = (n) => kola.forEach((prvek, i) => prvek.classList.toggle('hotovo', i < n));

  const ukonci = (dokonceno) => {
    zacatek = 0;
    zamotani = dokonceno ? 0 : 1;
    nastavKrok(-1);
    faze.textContent = dokonceno ? 'Rozmotáno. Jak se cítíš?' : 'Minuta klidu jen pro tebe';
    tlacitko.textContent = dokonceno ? 'Ještě jednou' : 'Začít dýchat';
    nastavKola(dokonceno ? KOL : 0);
  };

  const animuj = (ted) => {
    snimek = requestAnimationFrame(animuj);
    let velikost = 0.86;

    if (zacatek) {
      const uplynulo = Math.max(0, ted - zacatek);
      const kolo = Math.floor(uplynulo / DELKA_KOLA);
      const cas = uplynulo % DELKA_KOLA;
      if (kolo >= KOL) {
        ukonci(true);
      } else {
        let vydech = 0;
        if (cas < 2500) {
          nastavKrok(0, 'Nádech');
          velikost = 0.72 + 0.2 * plynule(cas / 2500);
        } else if (cas < 3700) {
          nastavKrok(1, 'Ještě kousek');
          velikost = 0.92 + 0.1 * plynule((cas - 2500) / 1200);
        } else {
          nastavKrok(2, 'Dlouhý výdech');
          vydech = plynule((cas - 3700) / 6300);
          velikost = 1.02 - 0.3 * vydech;
        }
        zamotani = 1 - (kolo + (klidnyRezim ? 0 : vydech)) / KOL;
        nastavKola(kolo);
      }
    }
    if (klidnyRezim) velikost = 0.86;
    nakresli(zamotani, velikost, klidnyRezim ? 0 : ted / 5200);
  };

  tlacitko.addEventListener('click', () => {
    if (zacatek) return ukonci(false);
    zacatek = performance.now();
    nastavKola(0);
    tlacitko.textContent = 'Zastavit';
  });

  // Animace běží jen tehdy, když je cvičení vidět nebo spuštěné.
  new IntersectionObserver(([oblast]) => {
    cancelAnimationFrame(snimek);
    if (oblast.isIntersecting || zacatek) snimek = requestAnimationFrame(animuj);
  }).observe(najdi('#dychani'));
  nakresli(1, 0.86, 0);
}

/* ---------- Hra: praskání bublinek ---------- */
{
  const plocha = najdi('#bublinky');
  const stav = najdi('#bublinky-stav');

  const spocitej = () => {
    const zbyva = plocha.querySelectorAll('[aria-pressed="false"]').length;
    stav.textContent = zbyva ? `Zbývá ${zbyva}` : 'Hotovo! Ramena dolů, čelist povolit.';
  };
  const napln = () => {
    plocha.innerHTML = Array.from({ length: 30 }, (_, i) => `<button type="button" aria-pressed="false" aria-label="Bublinka ${i + 1}"></button>`).join('');
    spocitej();
  };

  plocha.addEventListener('click', (e) => {
    const bublinka = e.target.closest('button');
    if (!bublinka) return;
    bublinka.setAttribute('aria-pressed', 'true');
    spocitej();
  });
  najdi('#nove-bublinky').addEventListener('click', napln);
  napln();
}

/* ---------- Hra: 5-4-3-2-1 ---------- */
{
  const UKOLY = ['věcí, které vidíš', 'věci, kterých se dotkneš', 'zvuky, které slyšíš', 'vůně, které cítíš', 'chuť, kterou máš v puse'];
  const plocha = najdi('#smysly');
  let kolo = 0;

  const ukaz = () => {
    const pocet = 5 - kolo;
    plocha.innerHTML = pocet
      ? `<div class="kolik" aria-hidden="true">${pocet}</div>
         <p class="ukol">${pocet} ${UKOLY[kolo]}</p>
         <div class="kolecka">${Array.from({ length: pocet }, (_, i) => `<button type="button" aria-pressed="false" aria-label="Věc ${i + 1}">${i + 1}</button>`).join('')}</div>`
      : '<p class="ukol">A jsi zpátky tady</p><p>Funguje to i potichu v lavici.</p>';
  };

  plocha.addEventListener('click', (e) => {
    const kolecko = e.target.closest('button');
    if (!kolecko || kolecko.getAttribute('aria-pressed') === 'true') return;
    kolecko.setAttribute('aria-pressed', 'true');
    if (plocha.querySelector('[aria-pressed="false"]')) return;
    const hotove = kolo;
    setTimeout(() => {
      if (kolo !== hotove) return;
      kolo++;
      ukaz();
    }, 350);
  });
  najdi('#smysly-znovu').addEventListener('click', () => { kolo = 0; ukaz(); });
  ukaz();
}

/* ---------- První věty: kopírování ---------- */
document.querySelectorAll('.kopirovat').forEach((tlacitko) => {
  tlacitko.addEventListener('click', async () => {
    const veta = tlacitko.closest('figure').querySelector('blockquote').textContent;
    try {
      await navigator.clipboard.writeText(veta);
      tlacitko.textContent = 'Zkopírováno';
    } catch {
      tlacitko.textContent = 'Označ text a zkopíruj';
    }
    setTimeout(() => { tlacitko.textContent = 'Kopírovat'; }, 2000);
  });
});

/* ---------- Pravda, nebo mýtus ---------- */
{
  const VYROKY = [
    { text: 'Když mám při testu okno, znamená to, že nic neumím.', pravda: false, proc: `Silný stres rychle zhoršuje práci přední části mozku, která řídí soustředění a pracovní paměť. Co umíš, tam pořád je.${zdroj(3)}` },
    { text: 'Stres je vždycky jen špatný.', pravda: false, proc: `V šesti experimentech se mladí lidé krátce učili brát stres jako něco, co jim může pomoct. Reagovali pak na něj lépe.${zdroj(5)}` },
    { text: 'Pojmenovat, co cítím, má smysl.', pravda: true, proc: `Když lidé dali emoci slovní název, reagovalo mozkové centrum poplachu slaběji. Šlo o malou studii s dospělými.${zdroj(8)}` },
    { text: 'Bát se, co si o mně myslí ostatní, je jen přecitlivělost.', pravda: false, proc: `Přehled 208 studií ukázal, že právě hodnocení od ostatních, které nemáme pod kontrolou, vyvolává nejsilnější stresovou reakci.${zdroj(6)}` },
    { text: 'Opora blízkých souvisí s tím, jak se mladí lidé cítí.', pravda: true, proc: `Děti a dospívající, kteří cítí větší oporu, mívají méně příznaků deprese. Je to souvislost, ne důkaz příčiny.${zdroj(9)}` },
  ];
  const kviz = najdi('#kviz');
  let cislo = 0;
  let spravne = 0;

  const polozOtazku = () => {
    kviz.innerHTML = cislo < VYROKY.length
      ? `<p>${cislo + 1} z ${VYROKY.length}</p>
         <p class="vyrok">„${VYROKY[cislo].text}“</p>
         <div class="volby"><button class="tlacitko" type="button" data-odpoved="ano">Pravda</button><button class="tlacitko" type="button" data-odpoved="ne">Mýtus</button></div>`
      : `<p class="vyrok">${spravne} z ${VYROKY.length} správně</p>
         <p class="vysvetleni">Teď už víš, jak stres funguje. Řekni jednu z těch věcí někomu, kdo to zrovna potřebuje slyšet.</p>
         <button class="tlacitko" type="button" data-znovu>Hrát znovu</button>`;
  };

  kviz.addEventListener('click', (e) => {
    const tlacitko = e.target.closest('button');
    if (!tlacitko) return;
    if ('dalsi' in tlacitko.dataset) {
      cislo++;
      polozOtazku();
    } else if ('znovu' in tlacitko.dataset) {
      cislo = 0;
      spravne = 0;
      polozOtazku();
    } else {
      const vyrok = VYROKY[cislo];
      const trefa = (tlacitko.dataset.odpoved === 'ano') === vyrok.pravda;
      if (trefa) spravne++;
      kviz.innerHTML = `<p class="vyrok">${vyrok.pravda ? 'Pravda' : 'Mýtus'}</p>
        <p>${trefa ? 'Trefa!' : 'Tohle se splete snadno.'}</p>
        <p class="vysvetleni">${vyrok.proc}</p>
        <button class="tlacitko" type="button" data-dalsi>${cislo < VYROKY.length - 1 ? 'Další' : 'Výsledek'}</button>`;
    }
  });
  polozOtazku();
}

/* ---------- Zdroje: odkaz s číslem otevře seznam ---------- */
{
  const zdroje = najdi('#zdroje');
  document.addEventListener('click', (e) => {
    if (e.target.closest('a[href^="#zdroj-"]')) zdroje.open = true;
  });
  zdroje.addEventListener('toggle', () => {
    zdroje.querySelector('summary').textContent = zdroje.open ? 'Skrýt zdroje' : 'Zobrazit všechny zdroje';
  });
}
