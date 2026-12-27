export const guideIt = `# MIDNA — Guida metodologica e operativa

**Mapping Interface for Detection, Narrowing and Analysis**

MIDNA è uno strumento di geographic profiling che implementa una versione grid-based del modello **Criminal Geographic Targeting (CGT)** di Rossmo (Rossmo, 2000, 2025) e le cinque funzioni matematiche di distanza **Journey-to-Crime (JTC)** descritte da Levine (2013) per CrimeStat IV. La superficie baseline generata dal modello scelto può, opzionalmente, essere modificata mediante layer ambientali e di uso del suolo. Questo approccio è stato originariamente proposto e verificato per il CGT da Russo et al. (2026); la sua applicazione al JTC è un’estensione implementata in MIDNA.

MIDNA è concepita come una piattaforma modulare ed estensibile, destinata alla progressiva integrazione di ulteriori metodi di geographic profiling, funzioni di analisi spaziale e strumenti analitici. Tutti i calcoli vengono eseguiti localmente nel browser. I file caricati dall’utente non vengono inviati a un server come parte dell’analisi.

## Scopo e limiti

MIDNA è uno **strumento di prioritizzazione spaziale per la ricerca di anchor point** (come la residenza) di criminali seriali, non un sistema per identificare un individuo. Il modello, a partire dalla distribuzione dei crimini, assegna a ogni cella della superficie di studio un punteggio relativo che indica quali aree risultano maggiormente coerenti con il pattern spaziale osservato.

Una cella ad alta priorità non rappresenta una probabilità di colpevolezza, e una località a bassa priorità non consente di escludere un individuo o un luogo dall’indagine. Il profilo geografico deve essere interpretato insieme a tutte le altre informazioni investigative disponibili.

Il modello assume, in termini generali, che gli eventi analizzati appartengano a una serie sufficientemente coerente e che esista uno o più anchor point relativamente stabili che contribuiscano a strutturare il pattern spaziale. Serie molto brevi, eventi erroneamente collegati, marcato comportamento da commuter, cambiamenti di residenza o activity space, target backcloth fortemente disomogenei e luoghi del crimine non indipendenti possono ridurre la stabilità o l’interpretabilità del risultato (Rossmo, 2000).

L’**anchor point noto**, quando disponibile, viene utilizzato esclusivamente per valutare retrospettivamente la performance del modello. Non entra nel calcolo della superficie e non è necessario per generare un profilo geografico.

## Come iniziare

1. Nella **scheda Input**, carica un file **CSV** contenente i luoghi del crimine e specifica le colonne delle coordinate (latitudine/longitudine oppure X/Y, a seconda del CRS di input).
2. Facoltativamente, carica un **anchor point noto**, da file oppure manualmente. L’anchor serve esclusivamente per la valutazione del risultato e non modifica la superficie generata.
3. Nella **scheda Parametri**, configura il CRS di input e quello di analisi, il trattamento degli outlier e la risoluzione della griglia (a meno che non venga fornito un reticolo personalizzato). Scegli l’algoritmo GP baseline con i due pulsanti del modello sopra **Esegui analisi**, poi configura la funzione e i parametri corrispondenti nella scheda Parametri. Per il CGT scegli anche il motore di calcolo.
4. Facoltativamente, nella **scheda Layers**, aggiungi un DEM o layer poligonali di inclusione/esclusione per modificare la superficie baseline mediante pesi spaziali.
5. Premi **Esegui analisi** e monitora l’avanzamento attraverso la barra di stato.
6. Nella **scheda Output**, esamina la superficie generata e, quando è disponibile un anchor point noto, le metriche di valutazione. Il ranking completo può essere esportato in **CSV** o **GeoJSON**.

## Scheda Input

### Luoghi del crimine

Il file **CSV** deve contenere almeno due colonne corrispondenti alle coordinate dei luoghi del crimine.

Le coordinate devono essere coerenti con il CRS di input specificato nella **scheda Parametri**. Per dati espressi come latitudine e longitudine in gradi decimali, il CRS più comune è **EPSG:4326 — WGS 84**.

### Quali location utilizzare?

La qualità del profilo geografico dipende dalla qualità del linkage e dalla rilevanza spaziale dei punti inseriti (Rossmo, 2000). Eventi appartenenti a meccanismi diversi, location non indipendenti o punti che non rappresentano effettivamente location pertinenti alla serie possono produrre pattern fuorvianti.

MIDNA non verifica automaticamente se i luoghi del crimine siano riconducibili allo stesso offender o se siano investigativamente equivalenti: questa valutazione rimane responsabilità dell’analista.

### Anchor point

L’anchor point è facoltativo.

Può essere:

* caricato da un file **CSV** o **GeoJSON**;
* inserito manualmente tramite coordinate.

Quando viene caricato un file contenente più geometrie, viene utilizzata esclusivamente la prima geometria valida.

L’**anchor point noto** viene utilizzato per calcolare misure retrospettive quali Hit Score %, **Search Area** e **Guess Distance**. Non viene utilizzato per generare la superficie baseline o enhanced di nessuna delle due famiglie di algoritmi.

Importante: non è quindi necessario conoscere l’anchor point per utilizzare MIDNA su un caso non risolto.

### Reticolo personalizzato

È possibile caricare un **reticolo personalizzato** invece di utilizzare la griglia regolare generata automaticamente.

In questo caso MIDNA utilizza la geometria fornita dall’utente come unità di calcolo.

## Scheda Parametri

### CRS di input e CRS di analisi

Il CRS di input descrive il sistema di coordinate presente nei file caricati.

Il CRS di analisi è il sistema utilizzato per le operazioni spaziali, la costruzione della griglia e i calcoli di distanza che dipendono dal CRS.

Per dati inizialmente in latitudine/longitudine è comune utilizzare EPSG:4326 come CRS di input. Per analisi locali o regionali basate su distanze planari è generalmente preferibile un CRS proiettato appropriato alla regione di studio e con unità metriche, così che le distanze abbiano un significato fisico diretto.

La scelta del CRS non è quindi puramente grafica: può influenzare la geometria della griglia, i calcoli di distanza planare e i ranking risultanti. Quando si confrontano più analisi, mantenere costanti CRS di analisi, AOI e griglia.

MIDNA mostra un avviso quando il CRS di analisi selezionato è geografico.

Le coordinate geografiche sono angolari e il loro utilizzo può influenzare i calcoli basati su distanze planari, inclusi la buffer zone automatica B e la superficie CGT risultante. Per le analisi CGT planari rimane preferibile un CRS proiettato con unità lineari, appropriato alla regione di studio.

Il JTC si comporta diversamente: le distanze fornite alle cinque funzioni matematiche sono geodetiche sull’ellissoide WGS84 ed espresse in miglia internazionali, indipendentemente dal CRS di analisi selezionato. Il calcolo richiede coordinate geografiche nel sistema di riferimento corretto; le coordinate in un CRS proiettato devono essere trasformate, dove necessario, prima di calcolare le distanze geodetiche. Il CRS di analisi può comunque influenzare la geometria delle celle e la posizione dei centroidi, e quindi la superficie JTC risultante. Una griglia regolare espressa in gradi geografici non è necessariamente composta da celle di uguale area.

### Outlier spaziali — HubDist

MIDNA consente di identificare e, opzionalmente, rimuovere luoghi del crimine spazialmente periferici attraverso **HubDist**.

Per ogni luogo del crimine viene calcolata la distanza dal mean center della serie. Una location viene classificata come outlier quando:

**HubDist > μ + kₒᵤₜ × σ**

dove:

* **μ** è la media dei valori **HubDist**;
* **σ** è la loro deviazione standard;
* **kₒᵤₜ** è il moltiplicatore della deviazione standard impostato dall’utente.

Il valore **2σ** corrisponde alla regola utilizzata nell’implementazione presentata da Russo et al. (2026), sulla base di un criterio statistico convenzionale per l’identificazione di valori estremi (Ebdon, 1985).

#### Importante: un outlier non è necessariamente un errore

La classificazione statistica di un luogo del crimine come outlier non implica che il punto debba essere rimosso.

Una location periferica può rappresentare:

* un errore di linkage o geocoding;
* un evento non indipendente;
* un comportamento eccezionale;
* un viaggio più lungo del normale;
* un cambiamento nell’activity space;
* un anchor point secondario;
* oppure una componente reale e informativa del comportamento spaziale dell’offender.

La letteratura sul geographic profiling riconosce che punti anomali possono esercitare un’influenza sproporzionata sulla superficie, ma anche che l’anomalia può essere comportamentalmente significativa (Rossmo, 2000).

La rimozione degli outlier **non deve quindi essere interpretata come una procedura** che migliora automaticamente l’accuratezza di un modello di geographic profiling.

In alcune distribuzioni, uno o pochi punti estremamente periferici possono ampliare fortemente l’AOI, modificare le nearest-neighbour distances e alterare la geometria complessiva della superficie. In tali casi la loro esclusione può produrre un profilo geografico più concentrato e maggiormente rappresentativo del core spatial pattern, riducendo il costo della ricerca. Tuttavia, la rimozione può eliminare informazione reale e peggiorare la localizzazione dell’anchor.

#### Effetto sull’analisi

Con una griglia generata automaticamente, i punti rimossi vengono esclusi:

* dal calcolo dell’AOI;
* dalla costruzione della griglia;
* dal calcolo dell’algoritmo GP baseline selezionato;
* dal calcolo automatico della buffer zone del CGT, quando **B = Auto**.

Di conseguenza, l’AOI viene ridefinita sul set di luoghi del crimine mantenuti.

Quando viene utilizzato un **reticolo personalizzato**, la geometria della griglia rimane invariata: gli outlier eventualmente rimossi non partecipano all’algoritmo baseline selezionato né, per il CGT, al calcolo automatico di B, ma non modificano l’estensione del reticolo fornito dall’utente.

### Griglia

La griglia suddivide l’area di studio in celle sulle quali l’algoritmo GP selezionato calcola il proprio score.

Una griglia più fine produce una rappresentazione spaziale più dettagliata, ma aumenta il costo computazionale.

Una griglia più grossolana riduce il tempo di calcolo ma può nascondere variazioni locali della superficie.

La risoluzione deve quindi essere considerata una **scelta analitica**, non soltanto grafica.

Nei confronti tra modelli o scenari è importante mantenere costanti AOI, CRS e struttura della griglia.

La configurazione della griglia automatica viene disabilitata quando viene fornito un **reticolo personalizzato**.

### Algoritmi di geographic profiling (GP)

MIDNA offre due famiglie di modelli per stimare la priorità dell’anchor point: il CGT di Rossmo e il JTC di Levine. Scegli una famiglia con i due pulsanti sopra **Esegui analisi**. Se scegli il JTC, seleziona una delle sue cinque funzioni di distanza e configura i parametri corrispondenti nella scheda Parametri.

Entrambe le famiglie generano una superficie baseline su griglia aggregando i contributi dei luoghi del crimine mantenuti. Differiscono per metrica di distanza, forma funzionale e parametri. Gli stessi modificatori ambientali, strumenti di visualizzazione e metriche di valutazione possono essere utilizzati per esaminare i profili risultanti, fatte salve le distinzioni descritte in questa guida.

#### Rossmo — Criminal Geographic Targeting (CGT)

MIDNA implementa la struttura del **Criminal Geographic Targeting (CGT)** proposta da Rossmo.

Il modello combina:

1. un effetto di distance decay, per cui la compatibilità con un anchor tende a diminuire all’aumentare della distanza dai luoghi del crimine;
2. una buffer zone, che riduce la priorità immediatamente in prossimità dei luoghi del crimine, rappresentando l’ipotesi che un offender possa evitare di agire troppo vicino al proprio anchor point per ridurre il rischio di riconoscimento.

I principali parametri sono f, g, B e K.

MIDNA calcola la distanza tra i centroidi delle celle della griglia e i luoghi del crimine come distanza di Manhattan (L1), che dipende dall’orientamento degli assi del sistema di coordinate.

Per un raggio di buffer B positivo, la struttura standard del CGT (Rossmo, 1995, 2000) può essere espressa come somma di contributi:

$$cgt$$

Qui dᵢ è la distanza di Manhattan dal centroide della cella al crimine i, e n è il numero di luoghi del crimine mantenuti. Questa è la formulazione matematica generale per B > 0, non una specifica di come il codice sorgente di MIDNA gestisce i casi numerici limite.

##### f — distance decay esterno

f controlla la velocità con cui il contributo di un luogo del crimine diminuisce oltre la buffer zone.

Valori più elevati producono generalmente un decadimento più rapido e una superficie maggiormente concentrata attorno ai luoghi del crimine.

##### g — comportamento interno alla buffer zone

g controlla la forma della funzione all’interno della buffer zone e quindi l’intensità con cui vengono de-prioritizzate le aree immediatamente prossime ai luoghi del crimine.

##### Default f = 1.2 e g = 1.2

MIDNA utilizza come default:

**f = 1.2**

**g = 1.2**

Questa scelta deriva dalla formulazione originaria di Rossmo (1995).

Tuttavia, il confronto empirico tra metodi di geographic profiling mostra che la performance può dipendere dalla specificazione dei parametri e dalle caratteristiche della serie; per questo valori alternativi possono essere esplorati quando l’obiettivo è condurre una sensitivity analysis, purché siano riportati in modo trasparente (Paulsen, 2006; Russo et al., 2026).

Per un’analisi standard, **f = g = 1.2** costituisce quindi il punto di partenza raccomandato; per analisi di ricerca, è preferibile verificare la stabilità del risultato rispetto a configurazioni alternative.

##### B — Buffer Zone

B rappresenta il raggio della buffer zone.

Quando **B = Auto**, MIDNA lo calcola a partire dalla struttura spaziale dei luoghi del crimine utilizzando metà della mean nearest-neighbour distance:

**B = ½ × mean nearest-neighbour distance**

coerentemente con l’operazionalizzazione della formula CGT descritta da Rossmo e utilizzata in Russo et al. (2026).

Coordinate dei crimini duplicate o coincidenti contribuiscono con nearest-neighbour distance pari a zero e possono quindi ridurre il valore automatico di B.

Se è attiva la rimozione degli outlier, il valore automatico viene calcolato esclusivamente sui luoghi del crimine mantenuti.

B può anche essere inserito manualmente quando esiste una giustificazione metodologica per utilizzare un buffer specifico.

Un valore di B diverso può modificare sensibilmente la posizione e l’estensione delle zone ad alta priorità. Per questo B dovrebbe essere sempre considerato un parametro da documentare nei risultati.

##### K — costante di scala CGT

K è una costante moltiplicativa della formula originale di Rossmo.

Il suo ruolo è principalmente quello di scalare numericamente i valori prodotti dalla funzione; quando viene applicata uniformemente a tutte le celle, non modifica l’ordinamento relativo della superficie.

##### Motore di calcolo (solo CGT)

Per il CGT, MIDNA mette a disposizione due implementazioni della stessa procedura:

**NumPy** è il motore raccomandato. Utilizza operazioni vettorializzate e riduce significativamente il tempo di calcolo, soprattutto su griglie di grandi dimensioni.

**Python loop** è l’implementazione originale utilizzata in Russo et al. (2026), un’implementazione di riferimento più lenta, utile per verificare la coerenza del risultato.

#### Levine — Journey-to-Crime (JTC)

In alternativa al CGT di Rossmo, MIDNA può calcolare la superficie baseline con una di cinque funzioni di distanza Journey-to-Crime descritte da Levine (2013) per CrimeStat IV.

##### Principio comune e unità di distanza

Ogni funzione f(d) definisce il contributo di un crimine a distanza d a una cella della griglia. I contributi di tutti i luoghi del crimine mantenuti vengono sommati:

$$jtcSum$$

Qui z è il centroide della cella, n è il numero di luoghi del crimine mantenuti e dᵢ(z) è la distanza dal centroide al crimine i.

La distanza è geodetica sull’ellissoide WGS84, in miglia internazionali (1 miglio = 1,609344 km). Non dipende dal CRS di analisi, che continua però a determinare la geometria della griglia. Mantenere le distanze in ingresso in miglia conserva la scala originale dei parametri di CrimeStat. Il JTC non utilizza i parametri f, g, K o B del CGT, né il motore di calcolo del CGT.

##### JTC — Esponenziale negativa (Levine, 2013, Eq. 13.15)

$$negativeExponential$$

**Parametri predefiniti:**

* A (coefficiente) = 1,89.
* b (tasso di decadimento) = 0,06 per miglio (b ≥ 0).

Il contributo massimo si ha a distanza zero; lo score decade poi a un tasso proporzionale costante, dimezzandosi ogni 11,55 miglia circa con i valori predefiniti. La funzione non prevede una riduzione a breve distanza. Levine utilizza un esponente con segno B = −0,06; la b non negativa di MIDNA è matematicamente equivalente.

##### JTC — Normale (Levine, 2013, pp. 13.18–13.19)

$$normal$$

**Parametri predefiniti:**

* μ (distanza del picco) = 4,2 miglia (circa 6,76 km).
* σ (deviazione standard) = 4,6 miglia (circa 7,40 km).
* A (coefficiente) = 29,5.

Il contributo massimo si ha a distanza μ, mentre σ controlla l’ampiezza della curva. Se l’area di studio non comprende la distanza del picco, la cella con lo score più alto può trovarsi sul bordo della griglia. MIDNA segnala questo caso nella scheda Output.

##### JTC — Esponenziale negativa troncata (Levine, 2013, Eq. 13.19–13.20)

$$truncatedNegativeExponential$$

**Parametri predefiniti:**

* P (valore di picco) = 13,8.
* dₚ (distanza del picco) = 0,4 miglia (circa 0,64 km).
* C (esponente) = −0,2 per miglio (C ≤ 0).

Il contributo aumenta linearmente da zero al picco e poi decade esponenzialmente. I due segmenti si raccordano con continuità. La riduzione a breve distanza non è lo stesso meccanismo matematico della buffer zone di Rossmo.

##### JTC — Lognormale (formulazione di Levine)

$$lognormal$$

Per d = 0 la funzione è definita dal suo valore limite, f(0) = 0.

**Parametri predefiniti:**

* μ (parametro di media) = 4,2.
* σ (parametro di deviazione standard) = 4,6.
* A (coefficiente) = 8,6.

I parametri μ e σ si applicano all’argomento trasformato in logaritmo ln(d²), dove d è inserita numericamente in miglia; non sono distanze fisiche in miglia. La forma con distanza al quadrato segue la formulazione pubblicata da Levine (Levine, 2002, Eq. 9.24) e non deve essere confusa con la densità lognormale convenzionale della distanza.

Con questi valori predefiniti, il picco teorico si trova a circa 0,33 m dal luogo del crimine. La cella con il ranking più alto e la Guess Distance possono quindi cambiare con la risoluzione della griglia. Un Gini elevato può riflettere picchi molto acuti vicino ai luoghi del crimine anziché una maggiore accuratezza della localizzazione.

##### JTC — Lineare (Levine, 2013, Eq. 13.14)

$$linear$$

**Parametri predefiniti:**

* I (intercetta) = 1,9.
* m (pendenza) = −0,06 per miglio (m ≤ 0).

Il contributo diminuisce di una quantità costante con la distanza e raggiunge lo zero a circa 31,67 miglia con i valori predefiniti. Gli score negativi vengono portati a zero.

##### Interpretazione dei valori predefiniti JTC

I parametri predefiniti derivano dalla contea di Baltimore e non sono universalmente validi; devono essere considerati un punto di partenza documentato o un benchmark standardizzato. La calibrazione per giurisdizioni, tipi di reato o popolazioni diverse richiede dati indipendenti appropriati (Levine, 2013).

MIDNA implementa le funzioni matematiche pubblicate; l’equivalenza numerica con l’eseguibile originale di CrimeStat non è stata dimostrata.

#### Confrontare le famiglie di algoritmi

Gli score CGT e JTC rappresentano priorità spaziali relative, non probabilità. Gli score grezzi sono su scale specifiche di ciascun modello e non devono essere confrontati direttamente come se rappresentassero la stessa quantità sottostante. Quando si confrontano gli algoritmi, utilizzare lo stesso set di eventi, la stessa AOI, la stessa griglia e le stesse convenzioni di valutazione, e confrontare i ranking risultanti e, dove applicabili, le metriche di valutazione.

### Normalizzazione dello score

MIDNA può normalizzare gli score del modello su una scala **0–100** per facilitarne la visualizzazione e il confronto interno alla singola superficie.

La normalizzazione non deve essere interpretata come una conversione in probabilità.

Un valore pari a 80 significa che la cella ha un punteggio elevato relativamente alla superficie generata, **non che esista una probabilità dell’80%** che l’anchor si trovi in quella cella.

Per confronti quantitativi tra analisi diverse è consigliabile mantenere costanti le impostazioni di normalizzazione.

## Scheda Layers

La **scheda Layers** implementa l’estensione ambientale moltiplicativa descritta per il CGT da Russo et al. (2026). In MIDNA lo stesso approccio di ponderazione può essere applicato anche a una superficie baseline JTC.

I layer aggiuntivi non sostituiscono la superficie baseline selezionata. La superficie baseline viene calcolata normalmente e successivamente modificata applicando pesi spaziali alle celle.

In termini generali:

**Enhanced Score = Baseline Score × spatial weight(s)**

Quando più layer interessano la stessa cella, i rispettivi pesi si combinano moltiplicativamente.

Di conseguenza, gli effetti dei layer possono accumularsi. Per esempio, due pesi pari a 0.8 e 0.5 producono un moltiplicatore complessivo pari a 0.4.

Questo valore **non rappresenta una probabilità del 40%**: indica soltanto che lo score baseline della cella viene ridotto al 40% del suo valore precedente.

### Interpretazione dei layer

I layer devono essere considerati **spatial modifiers** della superficie baseline.

Essi rappresentano informazioni ambientali, territoriali o di land use che l’analista considera pertinenti alla specifica ipotesi di anchor point.

I relativi pesi non costituiscono coefficienti universali validati per qualsiasi città, offender o offence type. Devono essere giustificati teoricamente o empiricamente e interpretati come parte dello scenario analitico.

### Layer DEM

Il layer DEM utilizza l’elevazione media di ogni cella per assegnare un peso in funzione della classe altimetrica.

La classificazione predefinita distingue:

* pianura: **0 ≤ elevazione < 250 m**;
* collina: **250 ≤ elevazione < 350 m**;
* montagna: **≥350 m**;
* celle senza dato o con quota inferiore alla soglia minima.

Questi sono i default correnti dell’applicazione e non devono essere interpretati come classificazioni geomorfologiche universali.

In una nuova area geografica, le soglie e i pesi dovrebbero essere rivalutati rispetto alla topografia locale, alla distribuzione residenziale e all’ipotesi investigativa specifica.

### Prestazioni

Per ogni cella della griglia deve essere calcolata l’informazione raster necessaria alla classificazione.

Il costo computazionale cresce quindi con il numero di celle. Con una griglia 200 × 200, corrispondente a 40.000 celle, un DEM può richiedere un tempo sensibilmente maggiore rispetto a layer esclusivamente vettoriali.

### Layer di inclusione ed esclusione

Le denominazioni inclusion layer ed exclusion layer descrivono il ruolo concettuale assegnato alla variabile e non implicano necessariamente una decisione binaria.

Un exclusion layer può ridurre lo score del modello nelle aree considerate meno compatibili con l’anchor hypothesis senza eliminarle completamente.

Analogamente, un inclusion layer può aumentare il punteggio delle celle ritenute più plausibili senza trattare la presenza della caratteristica come prova definitiva.

A una cella viene assegnato il peso di intersezione configurato ogni volta che la sua geometria interseca il layer, compreso il contatto limitato al solo confine condiviso; MIDNA non utilizza una ponderazione proporzionale alla sovrapposizione.

### Perché utilizzare pesi intermedi?

Una singola cella può contenere più land uses.

Per esempio, una cella può intersecare contemporaneamente:

* una zona residenziale;
* un parco;
* una strada;
* un’area commerciale.

Assegnare automaticamente valore zero perché una piccola porzione della cella interseca una categoria di esclusione potrebbe eliminare anche una porzione spazialmente plausibile.

Per questo, quando esiste incertezza o mixed land use, sono generalmente preferibili pesi intermedi.

Un peso pari a 0 produce invece una vera esclusione dalla superficie enhanced e dovrebbe essere utilizzato soltanto quando l’incompatibilità con l’anchor hypothesis è analiticamente giustificabile.

### Shapefile

I layer poligonali possono essere caricati anche in formato Shapefile.

Un file \`.shp\` da solo non contiene tutte le informazioni necessarie. Devono essere disponibili almeno i file associati:

* \`.shp\`
* \`.shx\`
* \`.dbf\`

e, quando disponibile, anche \`.prj\`.

Per caricare correttamente uno Shapefile:

1. utilizzare Sfoglia cartella e selezionare la cartella contenente tutti i componenti; oppure
2. utilizzare Sfoglia file multipli e selezionare manualmente i file associati.

Ogni layer può essere temporaneamente disabilitato senza rimuoverlo, consentendo di confrontare rapidamente scenari alternativi.

## Esegui analisi

Dopo aver configurato i dati di input, i parametri del modello e gli eventuali layer, premi **Esegui analisi**. Monitora la barra di stato fino al completamento del calcolo. Per confrontare scenari, modifica soltanto le impostazioni pertinenti all’ipotesi da verificare e lascia invariate le altre.

## Scheda Output

MIDNA restituisce sempre il risultato del modello **Baseline**, costituito esclusivamente dal modello scelto (CGT di Rossmo o una funzione JTC).

Quando vengono applicati uno o più spatial layers, viene inoltre restituito il modello **Enhanced**.

Il confronto tra **Baseline** ed **Enhanced** permette di valutare come le informazioni contestuali abbiano modificato la prioritizzazione spaziale.

Quando non viene fornito un anchor point, MIDNA genera comunque la superficie e il ranking, ma le metriche che richiedono ground truth non sono disponibili.

Se l’**anchor point noto** si trova all’esterno della griglia di analisi, viene trattato come fuori dominio: MIDNA non sostituisce la cella di griglia più vicina e le metriche retrospettive non vengono riportate. Se l’anchor si trova in una cella resa ineleggibile da un peso ambientale o di uso del suolo pari a zero, nel modello **Enhanced** viene trattato come un’esclusione esplicita, non come un ordinario risultato a punteggio zero.

### Legenda della heatmap

La superficie viene rappresentata attraverso **21 fasce di priorità**, dalla fascia più calda alla più fredda.

Le tonalità calde rappresentano le celle maggiormente prioritarie; le tonalità progressivamente più scure rappresentano livelli inferiori di priorità.

Il colore è una rappresentazione del **ranking relativo** della superficie, non della probabilità che un particolare individuo si trovi in una determinata area.

#### Scala adattiva

MIDNA costruisce la scala cromatica sulla distribuzione degli score del modello della singola analisi.

Quando la distribuzione è relativamente uniforme, come può avvenire con esponenti di distance decay moderati, la trasformazione rimane prossima a una scala lineare.

Quando pochi valori sono molto più elevati del resto della distribuzione, la scala viene progressivamente compressa in modo simile a una trasformazione logaritmica. Questo evita che poche celle estreme occupino le prime fasce e che la quasi totalità della superficie venga rappresentata con un unico colore molto scuro.

La trasformazione riguarda la visualizzazione della superficie: non modifica gli score originali del modello né il loro ordinamento.

Legenda, heatmap e contorni utilizzano la stessa classificazione, così che un determinato livello di score sia rappresentato coerentemente in tutte le visualizzazioni.

#### Rank

Rank indica la posizione ordinale della fascia cromatica:

* 1 = fascia più calda / priorità maggiore
* 21 = fascia più fredda / priorità minore

**Rank non rappresenta una probabilità.**

#### Actual

Actual mostra la soglia di score del modello associata alla fascia, espressa nella scala numerica utilizzata dalla specifica analisi.

Il valore è utile per collegare la rappresentazione cromatica agli score effettivi del modello.

#### Priority %

Priority % normalizza la soglia della fascia tra:

* 100% = fascia più prioritaria
* 0% = fascia meno prioritaria

Il valore è relativo alla distribuzione della singola run.

Pertanto, una Priority del 90% in due analisi differenti non implica necessariamente lo stesso score del modello o la stessa evidenza spaziale.

**Priority % non è una probabilità di localizzazione dell’anchor**.

#### Hit Score % nella legenda

Per ogni fascia, **Hit Score %** indica la quota cumulativa di celle aventi un punteggio pari o superiore alla soglia della fascia.

Può essere letto come:

“quanta parte della griglia è compresa tra la massima priorità e questo livello?”

Con celle di uguale area, il valore rappresenta anche la quota proporzionale della superficie coperta.

#### Z-Score

Lo Z-Score esprime di quante deviazioni standard la soglia della fascia si trovi sopra o sotto lo score medio del modello sulla griglia.

È un indicatore descrittivo della posizione relativa della fascia nella distribuzione dei punteggi.

Uno Z-Score elevato indica che quella fascia appartiene alla parte più estrema della distribuzione.

**Non deve essere interpretato come test statistico, livello di significatività o probabilità.**

Poiché le superfici dei modelli possono essere fortemente asimmetriche, lo Z-Score è principalmente utile come descrittore della concentrazione relativa.

### Contorni heatmap

Il comando Contorni heatmap sostituisce la visualizzazione a celle con linee smussate che seguono i confini delle fasce di priorità, analogamente alle isolinee di una carta topografica.

I contorni sono una **funzione esclusivamente grafica**: non modificano score del modello, ranking o metriche.

Sono disponibili soltanto quando:

* viene utilizzata la griglia generata automaticamente;
* il CRS di analisi è impostato esattamente su EPSG:4326.

La funzione viene disabilitata con un **reticolo personalizzato** o con un CRS di analisi differente.

Questa limitazione riguarda il rendering dei contorni e non costituisce una raccomandazione metodologica a utilizzare EPSG:4326 come CRS di analisi.

### Coefficiente di Gini

Il coefficiente di Gini descrive la concentrazione della distribuzione degli score del modello sulla griglia.

Valori più elevati indicano che una quota maggiore del punteggio complessivo è concentrata in una porzione relativamente piccola delle celle.

Valori più bassi indicano una superficie più uniforme o diffusa.

Un Gini elevato **non significa automaticamente** che il profilo geografico sia più accurato.

Un modello può produrre una superficie estremamente concentrata nel posto sbagliato.

Il coefficiente di Gini misura quindi la concentrazione, non la correttezza della localizzazione.

La relativa curva di Lorenz consente di visualizzare graficamente la distribuzione della concentrazione.

### Hit Score %

Quando è disponibile un **anchor point noto**, MIDNA identifica la cella che lo contiene e determina il relativo score del modello.

L’**Hit Score %** indica la percentuale cumulativa di celle con un punteggio pari o superiore a quello della cella contenente l’anchor.

Valori più bassi indicano che la posizione realmente nota è stata collocata più in alto nel ranking.

Con una griglia regolare composta da celle della stessa area, l’**Hit Score %** può essere interpretato anche come quota proporzionale dell’area di ricerca.

Con celle di area fisica diversa (inclusi alcuni reticoli personalizzati e le griglie regolari in gradi geografici), questa equivalenza non è garantita: utilizzare la **Search Area** per interpretare l’effettivo spazio da esaminare.

Quando un peso ambientale o di uso del suolo pari a zero rende ineleggibile una parte della griglia, MIDNA riporta l’**Hit Score %** sia sull’intera AOI sia sul solo dominio eleggibile, insieme all’area eleggibile (la quota della griglia che rimane eleggibile). Un **Hit Score %** sull’intera AOI più basso può in parte riflettere la contrazione del dominio eleggibile anziché un ranking migliore, per cui i due valori devono essere letti congiuntamente.

### Search Area

La **Search Area** rappresenta l’area complessiva, espressa in km², delle celle aventi uno score del modello pari o superiore a quello della cella contenente l’anchor.

Essa traduce il ranking in una misura direttamente interpretabile in termini di superficie prioritaria da esaminare.

Più bassa è la **Search Area** necessaria a raggiungere l’**anchor point noto**, maggiore è l’efficienza retrospettiva del profilo.

### Guess Distance

La **Guess Distance** misura la distanza tra:

* il punto rappresentativo della cella con lo score massimo del modello;
* l’**anchor point noto**.

È una misura intuitiva ma deve essere interpretata come indicatore descrittivo complementare, non come sintesi completa della qualità del profilo geografico.

Un geographic profile è infatti una superficie di prioritizzazione e non una semplice previsione puntuale. Due modelli possono avere una **Guess Distance** simile ma differire considerevolmente nella quantità di area che sarebbe necessario esaminare prima di raggiungere l’anchor.

Per questo MIDNA attribuisce particolare rilevanza a **Hit Score %** e **Search Area**.

### Confrontare Baseline ed Enhanced

Una riduzione di Hit Score o **Search Area** nel modello **Enhanced** indica che i layer hanno collocato l’**anchor point noto** in una porzione relativamente più prioritaria della superficie.

Tuttavia, una maggiore concentrazione del profilo — inclusa una crescita del coefficiente di Gini — non costituisce da sola evidenza di maggiore accuratezza.

Quando MIDNA viene utilizzato per ricerca o validazione, il confronto dovrebbe considerare congiuntamente:

* **Hit Score %**;
* **Search Area**;
* **Guess Distance**;
* Gini;
* stabilità rispetto a parametri e preprocessing;
* plausibilità teorica dei layer utilizzati.

### Esportazione

Il ranking completo può essere esportato dalla barra superiore in:

* **CSV**, con eventuali file sidecar \`.csvt\` e \`.prj\`;
* **GeoJSON**.

L’esportazione consente di analizzare i risultati in software GIS esterni e di documentare in modo riproducibile i parametri e le superfici generate.

## Interpretazione responsabile

MIDNA deve essere utilizzato per **prioritizzare aree**, non per attribuire responsabilità individuale.

Il modello non determina:

* chi abbia commesso un reato;
* se un determinato indirizzo appartenga all’offender;
* se una persona debba essere esclusa perché si trova in un’area a bassa priorità;
* se un singolo scenario parametrico rappresenti la “vera” distribuzione spaziale.

Quando il risultato cambia sostanzialmente modificando il trattamento degli outlier, l’algoritmo selezionato o i suoi parametri, CRS, AOI, risoluzione o pesi dei layer, questa instabilità costituisce un’informazione metodologicamente rilevante e dovrebbe essere documentata.

Per applicazioni di ricerca, è raccomandato registrare almeno:

**dataset utilizzato; CRS di input e di analisi; AOI; specifiche della griglia; trattamento degli outlier; algoritmo GP baseline; metrica e unità di distanza; parametri CGT (f, g, B, K) e motore di calcolo, oppure la funzione JTC selezionata e tutti i suoi parametri;**

**layer utilizzati; pesi; impostazioni di normalizzazione; versione di MIDNA.**

Queste informazioni consentono di riprodurre l’analisi e aiutano a distinguere gli effetti del modello da quelli delle **scelte analitiche**.

## Base metodologica

Le implementazioni baseline di MIDNA si basano sul framework Criminal Geographic Targeting proposto da Rossmo (1995, 2000, 2025) e sulle funzioni matematiche Journey-to-Crime descritte da Levine (2013) per CrimeStat IV.

L’integrazione moltiplicativa di informazioni ambientali e di uso del suolo nella superficie CGT segue il proof of method descritto da Russo et al. (2026). L’applicazione di questo approccio di ponderazione al JTC è un’estensione di MIDNA, non un risultato validato in quella pubblicazione.

MIDNA è un’implementazione indipendente di questi metodi. Non deve essere inteso come una versione del software commerciale RIGEL o dell’eseguibile CrimeStat.

## Bibliografia

Ebdon, D. (1985). *Statistics in geography* (2nd ed.). Blackwell.

Levine, N. (2002). *CrimeStat II: Spatial modeling, Part III*. https://www.ojp.gov/pdffiles1/nij/grants/195774.pdf

Levine, N. (2013). Journey-to-crime estimation. In *CrimeStat IV: A spatial statistics program for the analysis of crime incident locations* (Chap. 13). National Institute of Justice. https://nij.ojp.gov/library/publications/journey-crime-estimation-crimestat-iv-spatial-statistics-program-analysis

Paulsen, D. J. (2006). Human versus machine: A comparison of the accuracy of geographic profiling methods. *Journal of Investigative Psychology and Offender Profiling, 3*(2), 77–89. https://doi.org/10.1002/jip.46

Rossmo, D. K. (1995). *Geographic profiling: Target patterns of serial murderers* [Doctoral dissertation, Simon Fraser University].

Rossmo, D. K. (2000). *Geographic profiling*. CRC Press.

Rossmo, D. K. (2025). *Geographic profiling* (2nd ed.). Routledge.

Russo, S. M., Bottini, G., Quattrociocchi, D., & Leitner, M. (2026). Enhancing Rossmo's criminal geographic targeting model through environmental and land-use spatial layers: A case study of the Atlanta homicides (1979–1981). *Crime Science, 15*, Article 18. https://doi.org/10.1186/s40163-026-00278-w

Per ulteriori approfondimenti metodologici, dettagli di validazione e riferimenti aggiuntivi, si vedano Russo et al. (2026) e Levine (2013).
`;
