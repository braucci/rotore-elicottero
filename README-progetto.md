# Note di progetto

## Struttura

| File | Contenuto |
|---|---|
| `index.html` | pagina e caricamento degli script |
| `css/stile.css` | aspetto dell'interfaccia, LIM e telefono |
| `js/fisica.js` | modello del rotore, senza grafica |
| `js/tavole.js` | tavole e grafici in 2D |
| `js/modello.js` | testa del rotore ed elicottero in 3D |
| `js/scena.js` | cabina, pilota, paesaggio, giroscopio, sezione di pala |
| `js/lezioni.js` | testi, teoria ed esempi delle 21 lezioni |
| `js/app.js` | comandi, animazioni, etichette, letture |

Non serve compilare. three.js r159 e i caratteri sono nel repository: la pagina non carica nulla da altri siti. In locale serve un server, ad esempio `python3 -m http.server`.

## Convenzioni

Rotore antiorario visto dall'alto; posizioni della Figura 16: 1 muso, 2 sinistra (pala retrocedente), 3 coda, 4 destra (pala avanzante). Simboli T_R, T_c, W, Π e C_R (coppia di reazione). I numeri fra parentesi nei pannelli di teoria sono quelli delle equazioni della monografia.

## Metodo

- Teoria dell'elemento di pala e della quantità di moto, con velocità indotta uniforme; in avanzamento, formula di Glauert.
- Equazione del flappeggio integrata nel tempo (Runge-Kutta): il ritardo di 90° è un risultato del calcolo, non un'impostazione.
- Potenza richiesta come somma di indotta, di profilo e parassita; densità dell'atmosfera standard.

## Elicottero guida

| Grandezza | Valore | Origine |
|---|---|---|
| raggio R | 5 m | § 5.9 |
| Mach massimo in punta, velocità del suono | 0,78; 341 m/s | § 5.9 |
| giri del rotore | 420 giri/min | scelta, sotto il limite di 444 del § 5.9 |
| massa; pale | 2000 kg; 3 pale da 0,35 m di corda e 32 kg | scelta |
| svergolamento | −8° | scelta |
| motore; rotore di coda | 6000; 2100 giri/min | scelta |
| potenza disponibile al rotore | 380 kW al livello del mare | scelta |
| coefficienti di potenza | fattore indotto 1,15; C_D0 = 0,008; area parassita 0,8 m² | scelta |

## Verifiche

| Caso | Valore atteso | Webapp |
|---|---|---|
| § 5.9, giri massimi | 444 giri/min | 444,3 giri/min |
| velocità indotta a punto fisso | 10,10 m/s | 10,10 m/s |
| ritardo del flappeggio | 90° | 90,0° |
| ampiezza del flappeggio con 6° di ciclico | 6° | 6,0° |
| somma delle portanze delle tre pale | 19 620 N | 19 620 N |
| trazione in volo a 20, 33, 45 e 60 m/s | pari al peso | scarto minore dello 0,1 % |

## Limiti di validità

- Pala rigida con cerniera di flappeggio sull'asse, portanza lineare con l'incidenza.
- La riduzione di potenza per effetto suolo usa la formula empirica di Hayden, che non è nella monografia.
- Sono qualitativi: distribuzione del carico lungo la pala, anello vorticoso, angoli di assetto, sequenza di autorotazione, diagramma quota–velocità.
- Il brandeggio e le frecce delle forze laterali sono amplificati per renderli visibili.
