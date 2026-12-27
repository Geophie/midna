<p align="center">
  <img src="public/midna-logo.png" alt="Logo MIDNA" width="120">
</p>

<h1 align="center">MIDNA</h1>

<p align="center"><strong>M</strong>apping <strong>I</strong>nterface for <strong>D</strong>etection, <strong>N</strong>arrowing and <strong>A</strong>nalysis</p>

🇬🇧 [English version](README.md)

Applicazione web di *geographic profiling* che implementa il modello *Criminal Geographic Targeting* (CGT) di Rossmo e cinque funzioni di distanza *Journey-to-Crime* (JTC), con layer ambientali e di uso del suolo opzionali.

MIDNA genera una superficie di priorità geografica a partire dai luoghi del crimine, evidenziando le aree in cui è più probabile si trovi l'anchor point dell'autore. La superficie baseline, calcolata con il CGT o con il JTC, può essere arricchita con informazioni spaziali quali altimetria, zone di inclusione e zone di esclusione.

L'intera analisi viene eseguita nel browser tramite [Pyodide](https://pyodide.org/): i dati caricati restano sul dispositivo dell'utente e non vengono inviati a un backend applicativo.

## Usa MIDNA

**Applicazione web:** [Apri MIDNA](https://midnamap.vercel.app/)

L'applicazione è pensata per l'uso diretto online; non sono richiesti un'installazione locale né un ambiente Python.

L'applicazione include una **Guida** integrata (tab Guida) con la documentazione metodologica e operativa completa: scopo e limiti, procedura passo-passo, definizione dei parametri, interpretazione dei layer, metriche di output, legenda e note sull'interpretazione responsabile, bibliografia. Questo README riassume il workflow; la Guida in-app è il riferimento completo.

## Funzionalità

1. Caricamento dei luoghi del crimine da CSV.
2. Definizione dell'area di interesse (AOI) e generazione automatica, o caricamento, della griglia di analisi.
3. Rimozione opzionale degli outlier spaziali.
4. Calcolo sulla griglia del punteggio CGT di Rossmo o, in alternativa, di una funzione Journey-to-Crime (JTC).
5. Integrazione opzionale di DEM, layer di inclusione e di esclusione.
6. Normalizzazione, classificazione e confronto del modello Baseline con quello Enhanced.
7. Metriche analitiche: coefficiente di Gini, curva di Lorenz, hit score, area di ricerca, Guess Distance.
8. Visualizzazione su mappa interattiva ed esportazione in CSV o GeoJSON.

L'interfaccia include tema chiaro/scuro, italiano e inglese, log di esecuzione, indicatore di avanzamento e annullamento dell'analisi.

La tab **Guida** documenta scopo e limiti, procedura d'uso, riferimento per ogni scheda, formule CGT e JTC, coefficiente di Gini, legenda della heatmap e interpretazione responsabile, bibliografia.

## Dati e parametri

I dati obbligatori sono i luoghi del crimine in formato CSV. Sono facoltativi l'anchor point noto (CSV, GeoJSON o coordinate manuali), usato solo per valutare il risultato, e la griglia personalizzata: se non viene fornita, l'applicazione la genera dall'area di analisi.

I parametri configurabili includono CRS di input e analisi, risoluzione della griglia e outlier; per il CGT i parametri di Rossmo `f`, `g`, `k`, la zona buffer `B` e il motore di calcolo; per il JTC la funzione di distanza e i suoi parametri. Per il CGT sono disponibili un'implementazione NumPy vettorizzata e una di riferimento basata su cicli.

I layer opzionali comprendono dati altimetrici/DEM, aree di inclusione (per esempio zone residenziali) e di esclusione (per esempio parchi o cimiteri), trasformati in pesi spaziali e combinati con la superficie baseline, CGT o JTC.

## Modelli Journey-to-Crime

La superficie baseline può essere calcolata con il CGT di Rossmo (predefinito) o con una di cinque funzioni JTC pubblicate da Levine (2013, *CrimeStat IV*, [capitolo 13](https://nij.ojp.gov/library/publications/journey-crime-estimation-crimestat-iv-spatial-statistics-program-analysis)): esponenziale negativa, normale, esponenziale negativa troncata, lognormale, lineare. Le distanze JTC sono miglia geodetiche WGS84 e non dipendono dal CRS di analisi.

I parametri predefiniti derivano dalla contea di Baltimore e non sono universali. MIDNA implementa le equazioni pubblicate; l'equivalenza numerica con l'eseguibile CrimeStat non è stata dimostrata. L'applicazione dei layer ambientali a una superficie JTC è un'estensione di MIDNA, non trattata nell'articolo collegato.

## Riproducibilità

Lo studio pubblicato ha usato:

```text
f = 4
g = 8
```

I valori predefiniti dell'applicazione sono invece `f = 1.2` e `g = 1.2`, come adottati dall'implementazione open source [`rgeoprofile`](https://rdrr.io/cran/rgeoprofile/man/cgt_profile.html). Entrambe le impostazioni sono modificabili nell'interfaccia.

`rgeoprofile` descrive questi valori come raccomandati da Rossmo (1995), ma è stato individuato solo dopo la pubblicazione: per questo i valori **non sono stati usati nello studio originale**. I test di sensibilità svolti durante lo sviluppo indicano comunque che i risultati principali dell'analisi pubblicata restano coerenti con `f = 1.2` e `g = 1.2`.

Quando gli outlier spaziali vengono mantenuti, questi valori migliorano sensibilmente la performance del modello Baseline senza layer ambientali, ma non annullano il contributo delle informazioni ambientali e di uso del suolo.

Nel caso degli omicidi di Atlanta il modello Enhanced continua a superare il modello Baseline corrispondente per prioritizzazione dell'anchor point e area di ricerca, anche se il miglioramento è più contenuto. Con queste impostazioni l'effetto più forte del modello Enhanced riguarda la concentrazione complessiva della superficie geografica risultante.

## Privacy e CRS

L'analisi viene elaborata localmente nel browser. Possono comunque essere effettuate normali richieste di rete per caricare l'applicazione, le librerie o le tessere cartografiche.

Il CRS influenza direttamente le distanze del modello CGT. Il valore predefinito, `EPSG:4326`, usa gradi angolari; per analisi rigorose è consigliabile scegliere un CRS proiettato adatto all'area geografica, ad esempio una zona UTM appropriata. Cambiando CRS possono cambiare graduatoria delle celle, unità e interpretazione del buffer `B`. Le distanze JTC sono sempre in miglia geodetiche WGS84, ma il CRS di analisi determina comunque la geometria della griglia e può quindi influenzare anche la superficie JTC.

## Architettura

L'interfaccia è costruita con [Next.js](https://nextjs.org/), React, Zustand e Leaflet. I moduli di analisi geospaziale Python, in `public/py/core`, vengono eseguiti da Pyodide in un Web Worker; la comunicazione con React usa [Comlink](https://github.com/GoogleChromeLabs/comlink). Le principali librerie geospaziali sono NumPy, GeoPandas, Rasterio, Shapely e PyProj.

## Sviluppo

Questa sezione riguarda solo chi vuole contribuire al codice sorgente: per usare MIDNA non serve installare nulla, si usa l'applicazione web.

Requisiti: Node.js e npm.

```bash
git clone https://github.com/Geophie/midna.git
cd midna
npm install
npm run dev
```

La mappa di sfondo usa le tessere CARTO, che richiedono una [chiave API](https://carto.com/basemaps/apikey). Inserisci la tua in un file `.env.local` nella cartella del progetto (escluso dal controllo versione):

```text
NEXT_PUBLIC_CARTO_API_KEY=la_tua_chiave
```

Senza chiave l'analisi funziona comunque, ma lo sfondo della mappa mostra la scritta "API KEY REQUIRED".

Il server locale è disponibile su `http://localhost:3000`. Il comando `predev` prepara automaticamente gli asset Pyodide. Per una build di produzione:

```bash
npm run build
```

Gli asset generati in `public/pyodide/` sono esclusi dal controllo versione e possono essere rigenerati manualmente con:

```bash
npm run prepare:assets
```

## Test

```bash
npm run test
npm run test:e2e
npm run test:golden
npm run test:golden:all
```

I comandi eseguono rispettivamente i test unitari Vitest, i test end-to-end Playwright, il confronto tra il motore NumPy ottimizzato e l'implementazione di riferimento, e l'insieme di tutte le verifiche di calcolo, compreso il controllo delle funzioni JTC rispetto ai valori di riferimento dello script da cui sono state adattate.

## Articolo collegato

> Russo, S.M., Bottini, G., Quattrociocchi, D., Leitner, M. (2026).  
> **Enhancing Rossmo's criminal geographic targeting model through environmental and land-use spatial layers: a case study of the Atlanta homicides (1979–1981).**  
> *Crime Science*, 15, Article 18.  
> https://doi.org/10.1186/s40163-026-00278-w

## Collaboratori

| Collaboratori | Ruolo | Contributo |
| --- | --- | --- |
| **Sofia Maria Russo** ([@Geophie](https://github.com/Geophie)) | Responsabile del progetto / Ricerca | Concetto originale, metodologia e autrice dello studio scientifico e degli script originali|
| **Giacomo Butera** ([@WhtNoiz](https://github.com/WhtNoiz)) | Sviluppatore | Applicazione React/Next.js, pipeline Pyodide nel browser, visualizzazione ed esportazione |

### Valutazione metodologica indipendente

Desideriamo ringraziare il **Dr René Gapert, Ricercatore Indipendente**, per la **revisione metodologica indipendente e la verifica delle correzioni** di MIDNA e per il dettagliato feedback tecnico che ha contribuito a orientare i successivi miglioramenti metodologici e di riproducibilità.

La revisione ha mostrato che, nelle condizioni di test considerate, l’implementazione convenzionale del modello Criminal Geographic Targeting (CGT) di MIDNA produce risultati estremamente vicini a quelli di un calcolo di riferimento sviluppato indipendentemente ed è numericamente stabile alle risoluzioni analizzate.

L'audit ha inoltre individuato diverse questioni metodologiche e di riproducibilità relative alla gestione degli anchor point fuori dominio o esclusi da vincoli ambientali, all'interpretazione dell'Hit Score Percentage in presenza di hard constraints ambientali, all'uso di CRS geografici, agli effetti delle coordinate duplicate sulla buffer zone automatica \(B\), alla dipendenza della distanza Manhattan dall'orientamento degli assi, alla semantica delle intersezioni dei layer ambientali, all'interpretazione del coefficiente di Gini, alla gestione dei ranking a pari punteggio, alla diagnostica della buffer zone e alla semantica della distanza dalla cella più vicina.

Questi risultati hanno guidato successive revisioni di MIDNA, tra cui stati espliciti per gli anchor, reporting separato di Full-AOI ed Eligible-domain HSP, reporting dell'area eleggibile, avvisi per CRS geografici, una documentazione più chiara delle sensibilità del modello e ulteriori miglioramenti di robustezza e diagnostica.

La revisione attesta la conformità dell'implementazione e la riproducibilità nelle condizioni testate; **non** costituisce una validazione predittiva generale, una certificazione operativa o una prova di superiorità predittiva rispetto ad altri metodi di geographic profiling. La revisione non riguarda i modelli Journey-to-Crime (JTC).

## Citazione

Per lavori accademici, citare lo studio associato:

```bibtex
@article{russo2026rossmo,
  author  = {Russo, S. M. and Bottini, G. and Quattrociocchi, D. and Leitner, M.},
  title   = {Enhancing Rossmo's criminal geographic targeting model through environmental and land-use spatial layers: a case study of the Atlanta homicides (1979--1981)},
  journal = {Crime Science},
  volume  = {15},
  article = {18},
  year    = {2026},
  doi     = {10.1186/s40163-026-00278-w}
}
```

Se si usano le funzioni JTC, citare anche:

```bibtex
@incollection{levine2013journey,
  author    = {Levine, N.},
  title     = {Journey-to-crime estimation},
  booktitle = {CrimeStat IV: A spatial statistics program for the analysis of crime incident locations},
  chapter   = {13},
  publisher = {National Institute of Justice},
  year      = {2013},
  url       = {https://nij.ojp.gov/library/publications/journey-crime-estimation-crimestat-iv-spatial-statistics-program-analysis}
}
```

Indicare inoltre il repository e, quando rilevante per la riproducibilità, la release o il commit usato.

## Licenza

Il repository è distribuito con licenza [Creative Commons Attribution-NonCommercial-ShareAlike 4.0 International](https://creativecommons.org/licenses/by-nc-sa/4.0/). Sono richiesti attribuzione e condivisione allo stesso modo; non è consentito l'uso commerciale. Consulta [`LICENSE`](LICENSE) per i termini completi.
