// Monde du jeu : pays, championnats, clubs (nommés par ville), sélections.
// Une entrée de club : Nom:couleur1:couleur2:capacité(k) — tout sauf le nom est facultatif.
const L = (id, code, nation, name, rep, promo, clubs) => ({ id, code, nation, name, rep, promo, clubs });
// promo = [montées directes vers le niveau au-dessus / descentes, places européennes [C1, C2, C3]]
export const LEAGUES = [
L('FRA1', 'fr', 'France', 'France · Division 1', 82, 3, `Paris:0b1e4b:d8232f:48|Marseille:ffffff:2f9fe0:67|Monaco:d61f2c:ffffff:18|Lille:d4202e:16213f:50|Lyon:ffffff:1b3f94:59|Nice:c8102e:111111:36|Lens:e2001a:ffd400:38|Strasbourg:1a5fb4:ffffff:26|Rennes:e1101a:111111:29|Toulouse:5b2a86:ffffff:33|Brest:e2001a:ffffff:15|Nantes:ffe500:0a8f3c:35|Le Havre:7cc0ec:14284b:25|Auxerre:ffffff:1c54a6:18|Angers:111111:ffffff:18|Lorient:ff7a1a:111111:18|Metz:7a1530:ffffff:28|Paris Sud:16294d:8ecae6:20`),
L('FRA2', 'fr', 'France', 'France · Division 2', 69, 3, `Saint-Étienne:0a9a48:ffffff:42|Montpellier:1a2f6b:f47b20:32|Reims:e2001a:ffffff:21|Troyes:1c5fb0:ffffff:20|Bastia:1b56b3:111111:16|Guingamp:e2001a:111111:18|Amiens:ffffff:1a1a1a:12|Grenoble:1f5bb5:ffffff:20|Clermont:9b1c3a:1c5fb0:13|Nancy:e2001a:ffffff:20|Le Mans:d52b1e:f7c600:25|Annecy:e1101a:ffffff:15|Dunkerque:1c5fb0:ffffff:5|Laval:ff6a13:111111:18|Pau:ffd400:16294d:4|Rodez:c1121f:f7c600:6|Boulogne:e2001a:111111:15|Saint-Ouen:0b6e3b:ffffff:10`),
L('FRA3', 'fr', 'France', 'France · Division 3', 60, 3, `Bordeaux:16294d:ffffff:42|Caen:1c3f94:e2001a:21|Dijon:e2001a:ffffff:15|Sochaux:ffd400:16294d:20|Orléans:ffd400:e2001a:8|Valenciennes:e2001a:ffffff:25|Ajaccio:e2001a:ffffff:10|Châteauroux:1c5fb0:e2001a:17|Rouen:e2001a:ffffff:12|Niort:1c5fb0:ffffff:11|Versailles:1c5fb0:e2001a:8|Villefranche:1c3f94:ffffff:4|Concarneau:1c5fb0:ffffff:6|Cannes:e2001a:ffffff:16|Aubagne:ffd400:1c5fb0:5|Bourg-en-Bresse:1c5fb0:ffffff:11|Quevilly:ffd400:111111:4|Évian:ff8fb1:1c5fb0:15`),
L('ENG1', 'gb-eng', 'Angleterre', 'Angleterre · Division 1', 88, 3, `Londres Nord:d71920:ffffff:60|Manchester Bleu:7cc0ec:14284b:53|Liverpool:c8102e:f6eb61:61|Londres Bleu:1c3f94:ffffff:40|Manchester Rouge:d71920:111111:74|Newcastle:111111:ffffff:52|Birmingham:6a1533:7cc0ec:42|Londres Blanc:ffffff:14284b:62|Nottingham:d71920:ffffff:30|Brighton:1c5fb0:ffffff:31|Londres Sud:1c4fa0:d71920:25|Bournemouth:c8102e:111111:11|Brentford:e2001a:ffffff:17|Londres Ouest:ffffff:111111:25|Liverpool Bleu:1c3f94:ffffff:52|Londres Est:7a1530:8ecae6:62|Leeds:ffffff:1c3f94:37|Wolverhampton:f9a01b:111111:32|Sunderland:e2001a:ffffff:49|Burnley:6c1d45:8ecae6:21`),
L('ENG2', 'gb-eng', 'Angleterre', 'Angleterre · Division 2', 74, 3, `Leicester:1c3f94:ffffff:32|Southampton:d71920:ffffff:32|Ipswich:1c4fa0:ffffff:29|Sheffield:e2001a:111111:32|Coventry:7cc0ec:ffffff:32|Middlesbrough:d71920:ffffff:34|West Bromwich:14284b:ffffff:26|Norwich:ffe500:0a8f3c:27|Watford:ffe500:111111:22|Hull:f9a01b:111111:25|Stoke:d71920:ffffff:30|Bristol:d71920:ffffff:27|Swansea:ffffff:111111:21|Derby:ffffff:111111:33|Preston:ffffff:14284b:23|Blackburn:1c5fb0:ffffff:31|Londres Docks:14284b:ffffff:20|Shepherd's Bush:1c5fb0:ffffff:18|Portsmouth:1c4fa0:ffffff:20|Oxford:ffe500:14284b:12|Birmingham Bleu:1c4fa0:ffffff:29|Greenwich:d71920:ffffff:27|Wrexham:d71920:ffffff:12|Sheffield Bleu:1c5fb0:ffffff:39`),
L('ENG3', 'gb-eng', 'Angleterre', 'Angleterre · Division 3', 63, 3, `Cardiff:1c5fb0:ffffff:33|Luton:f47b20:14284b:12|Bolton:ffffff:14284b:28|Huddersfield:1c5fb0:ffffff:24|Plymouth:0b6e3b:ffffff:17|Bradford:8a1538:f9a01b:25|Barnsley:d71920:ffffff:23|Reading:1c5fb0:ffffff:24|Wigan:1c5fb0:ffffff:25|Blackpool:f47b20:ffffff:17|Lincoln:d71920:ffffff:10|Peterborough:1c5fb0:ffffff:15|Stockport:1c5fb0:ffffff:11|Rotherham:d71920:ffffff:12|Exeter:d71920:ffffff:9|Mansfield:ffd400:1c5fb0:9|Doncaster:d71920:ffffff:15|Northampton:7a1530:ffffff:8|Leyton:d71920:ffffff:9|Stevenage:d71920:ffffff:7`),
L('ESP1', 'es', 'Espagne', 'Espagne · Division 1', 87, 3, `Madrid Blanc:ffffff:c9a227:81|Barcelone:1c3f94:a50044:99|Madrid Rouge:d71920:ffffff:70|Bilbao:d71920:ffffff:53|Villarreal:ffe500:1c4fa0:23|Séville Vert:0a9a48:ffffff:60|Saint-Sébastien:1c5fb0:ffffff:39|Valence:ffffff:111111:49|Séville Rouge:ffffff:d71920:43|Vigo:8ecae6:ffffff:25|Pampelune:c8102e:14284b:23|Gérone:d71920:ffffff:14|Vallecas:ffffff:d71920:15|Majorque:d71920:111111:23|Barcelone Ciel:1c7fd0:ffffff:40|Getafe:1c4fa0:ffffff:16|Vitoria:1c4fa0:ffffff:20|Elche:ffffff:0a8f3c:31|Valence Est:14284b:c8102e:26|Oviedo:1c4fa0:ffffff:30`),
L('ESP2', 'es', 'Espagne', 'Espagne · Division 2', 71, 3, `Saragosse:ffffff:1c4fa0:33|La Corogne:1c5fb0:ffffff:33|Las Palmas:ffe500:1c4fa0:32|Valladolid:6b2c91:ffffff:27|Leganés:1c5fb0:ffffff:12|Gijón:d71920:ffffff:30|Malaga:8ecae6:ffffff:30|Grenade:c8102e:ffffff:19|Almería:d71920:ffffff:17|Santander:0a8f3c:ffffff:22|Cadix:ffe500:1c4fa0:20|Cordoue:0a8f3c:ffffff:21|Huesca:1c3f94:c8102e:9|Eibar:1c3f94:c8102e:8|Burgos:ffffff:111111:12|Albacete:ffffff:111111:17|Castellón:111111:ffffff:15|Miranda:d71920:111111:6|León:ffffff:9b1c3a:13|Ceuta:ffffff:111111:6`),
L('ESP3', 'es', 'Espagne', 'Espagne · Division 3', 61, 3, `Tenerife:ffffff:1c4fa0:22|Murcie:d71920:ffffff:31|Carthagène:111111:ffffff:15|Ferrol:0a8f3c:ffffff:12|Alicante:1c5fb0:ffffff:29|Tarragone:d71920:ffffff:14|Lugo:d71920:ffffff:8|Ponferrada:1c5fb0:ffffff:8|Badajoz:111111:ffffff:15|Mérida:111111:ffffff:14|Algésiras:d71920:ffffff:7|Marbella:1c5fb0:ffffff:7|Sabadell:1c5fb0:ffffff:12|Pontevedra:7a1530:ffffff:10|Ibiza:8ecae6:ffffff:6|Alcorcón:ffe500:1c4fa0:6|Teruel:d71920:ffffff:5|Antequera:0a8f3c:ffffff:6|Avilés:1c5fb0:ffffff:5|Séville Jeunes:111111:ffffff:7`),
L('ITA1', 'it', 'Italie', 'Italie · Division 1', 85, 3, `Milan Bleu:1456a8:111111:76|Naples:12a0d7:ffffff:55|Turin Noir:111111:ffffff:41|Milan Rouge:c8102e:111111:76|Rome Rouge:8a1538:f9a01b:70|Bergame:1c5fb0:111111:25|Rome Ciel:8ecae6:ffffff:70|Bologne:a5162c:14284b:36|Florence:6b2c91:ffffff:43|Côme:1c5fb0:ffffff:14|Turin Grenat:7a1530:ffffff:28|Udine:ffffff:111111:25|Gênes:9b1c2e:14284b:33|Cagliari:a5162c:14284b:16|Parme:ffffff:ffd400:22|Vérone:ffd400:14284b:39|Lecce:ffd400:d71920:31|Sassuolo:0a8f3c:111111:21|Pise:14284b:111111:12|Crémone:d71920:8a8d91:16`),
L('ITA2', 'it', 'Italie', 'Italie · Division 2', 70, 3, `Palerme:f4a6c0:111111:36|Venise:f47b20:0b6e3b:11|Gênes Bleu:1c5fb0:ffffff:33|Bari:ffffff:d71920:58|Empoli:1c5fb0:ffffff:16|Monza:d71920:ffffff:17|Spezia:ffffff:111111:11|Modène:ffd400:14284b:21|Catanzaro:ffd400:d71920:14|Cesena:ffffff:111111:23|Frosinone:ffd400:1c5fb0:16|Reggio d'Émilie:8a1538:ffffff:21|Padoue:ffffff:d71920:32|Avellino:0a8f3c:ffffff:26|Pescara:8ecae6:ffffff:20|Mantoue:ffffff:d71920:14|Bolzano:ffffff:d71920:5|Castellammare:ffd400:14284b:7|Chiavari:8ecae6:ffffff:5|Carrare:ffd400:1c5fb0:4`),
L('ITA3', 'it', 'Italie', 'Italie · Division 3', 60, 3, `Salerne:7a1530:ffffff:37|Brescia:1c5fb0:ffffff:19|Catane:d71920:8ecae6:20|Vicence:d71920:ffffff:12|Foggia:d71920:111111:25|Pérouse:d71920:ffffff:23|Livourne:7a1530:ffffff:14|Trieste:d71920:ffffff:26|Ternana:d71920:0a8f3c:17|Messine:ffd400:d71920:38|Ravenne:ffd400:d71920:12|Arezzo:7a1530:ffffff:13|Novare:1c5fb0:ffffff:17|Cosenza:d71920:1c3f94:20|Crotone:d71920:1c3f94:16|Tarente:d71920:1c3f94:27|Rimini:d71920:ffffff:9|Sienne:111111:ffffff:15|Ancône:d71920:ffffff:23|Alexandrie:8a8d91:ffffff:5`),
L('GER1', 'de', 'Allemagne', 'Allemagne · Division 1', 85, 3, `Munich:dc052d:ffffff:75|Leverkusen:e2001a:111111:30|Dortmund:fde100:111111:81|Leipzig:ffffff:dd0741:47|Stuttgart:ffffff:e2001a:60|Francfort:e2001a:111111:58|Fribourg:e2001a:111111:34|Mayence:e2001a:ffffff:33|Brême:0a8f3c:ffffff:42|Wolfsbourg:65b32e:ffffff:30|Mönchengladbach:ffffff:0a8f3c:54|Augsbourg:ffffff:ba3733:30|Hoffenheim:1c63b7:ffffff:30|Berlin Rouge:eb1923:ffd400:22|Hambourg:ffffff:1c5fb0:57|Cologne:ffffff:e2001a:50|Heidenheim:e2001a:1c3f94:15|Hambourg Port:6b4423:ffffff:30`),
L('GER2', 'de', 'Allemagne', 'Allemagne · Division 2', 72, 3, `Berlin Bleu:1c4fa0:ffffff:74|Gelsenkirchen:1c4fa0:ffffff:62|Hanovre:0a8f3c:111111:49|Düsseldorf:e2001a:ffffff:54|Nuremberg:8a1538:ffffff:50|Kaiserslautern:c8102e:ffffff:50|Karlsruhe:1c4fa0:ffffff:34|Bochum:1c4fa0:ffffff:26|Kiel:1c4fa0:e2001a:15|Paderborn:1c3f94:111111:15|Darmstadt:1c4fa0:ffffff:18|Magdebourg:1c5fb0:ffffff:30|Elversberg:111111:ffffff:10|Fürth:0a8f3c:ffffff:17|Brunswick:ffd400:1c5fb0:23|Dresde:ffd400:111111:32|Bielefeld:1c5fb0:111111:27|Münster:0b6e3b:111111:12`),
L('GER3', 'de', 'Allemagne', 'Allemagne · Division 3', 61, 3, `Ratisbonne:d71920:ffffff:15|Ulm:111111:ffffff:17|Rostock:1c5fb0:ffffff:29|Essen:d71920:ffffff:20|Munich Bleu:8ecae6:ffffff:15|Sarrebruck:1c5fb0:111111:16|Cottbus:d71920:ffffff:22|Aue:6b2c91:ffffff:16|Mannheim:1c5fb0:111111:24|Wiesbaden:d71920:111111:15|Osnabrück:6b2c91:ffffff:16|Duisbourg:1c5fb0:ffffff:31|Ingolstadt:d71920:111111:15|Verl:111111:ffffff:5|Aix-la-Chapelle:ffd400:111111:33|Cologne Est:d71920:111111:8|Schweinfurt:0a8f3c:ffffff:15|Havelse:d71920:ffffff:3`),
L('POR1', 'pt', 'Portugal', 'Portugal · Division 1', 77, 3, `Lisbonne Vert:0a7a3c:ffffff:50|Lisbonne Rouge:d71920:ffffff:65|Porto:1c4fa0:ffffff:50|Braga:d71920:ffffff:30|Guimarães:ffffff:111111:30|Famalicão:1c3f94:ffffff:5|Barcelos:d71920:1c3f94:12|Estoril:ffe500:1c4fa0:8|Porto Damier:111111:ffffff:28|Moreira:0a8f3c:ffffff:6|Vila do Conde:0a8f3c:ffffff:9|Açores:d71920:ffffff:13|Funchal:ffffff:111111:5|Arouca:ffe500:1c3f94:6|Amadora:d71920:0a8f3c:9|Tondela:ffe500:0a8f3c:5|Alverca:d71920:1c3f94:7|Chaves:1c3f94:d71920:9`),
L('NED1', 'nl', 'Pays-Bas', 'Pays-Bas · Division 1', 76, 3, `Eindhoven:e2001a:ffffff:35|Amsterdam:ffffff:d2122e:55|Rotterdam:e2001a:111111:51|Alkmaar:e2001a:ffffff:19|Enschede:e2001a:ffffff:30|Utrecht:e2001a:ffffff:23|Nimègue:0a8f3c:e2001a:12|Heerenveen:1c4fa0:ffffff:27|Groningue:0a8f3c:ffffff:22|Rotterdam Est:111111:0a8f3c:11|Sittard:ffe500:0a8f3c:12|Deventer:e2001a:ffd400:10|Zwolle:1c5fb0:ffffff:14|Breda:ffe500:111111:19|Almelo:111111:ffffff:12|Volendam:f47b20:111111:7|Rotterdam Nord:e2001a:ffffff:5|Velsen:ffffff:1c5fb0:5`),
L('BEL1', 'be', 'Belgique', 'Belgique · Division 1', 74, 2, `Bruges:1c4fa0:111111:29|Bruxelles Union:ffd400:1c4fa0:9|Genk:1c4fa0:ffffff:24|Anderlecht:4b2a86:ffffff:22|Gand:1c4fa0:ffffff:20|Anvers:e2001a:ffffff:21|Liège:e2001a:ffffff:27|Malines:ffd400:e2001a:17|Charleroi:111111:ffffff:15|Westerlo:ffd400:1c4fa0:8|Saint-Trond:ffd400:1c4fa0:15|Louvain:ffffff:111111:10|Bruges Cercle:0a8f3c:111111:29|Dender:1c4fa0:ffffff:6|Waregem:0a8f3c:e2001a:12|La Louvière:0a8f3c:ffffff:8`),
L('TUR1', 'tr', 'Turquie', 'Turquie · Division 1', 77, 3, `Istanbul Rouge:a90432:fdb912:53|Istanbul Marine:ffed00:14284b:50|Istanbul Noir:111111:ffffff:42|Trébizonde:7a1530:8ecae6:40|Istanbul Ouest:f47b20:14284b:17|Samsun:e2001a:ffffff:33|Göztepe:ffd400:e2001a:20|Konya:0a8f3c:ffffff:42|Gaziantep:e2001a:111111:35|Rize:0a8f3c:1c5fb0:15|Antalya:e2001a:ffffff:32|Kayseri:ffd400:e2001a:32|Alanya:f47b20:0a8f3c:10|Kasımpaşa:1c3f94:ffffff:14|Eyüp:9b7fc7:ffd400:14|Ankara:e2001a:111111:20|Kocaeli:0a8f3c:111111:34|Karagümrük:e2001a:111111:12`),
L('SCO1', 'gb-sct', 'Écosse', 'Écosse · Division 1', 70, 2, `Glasgow Vert:0a8f3c:ffffff:60|Glasgow Bleu:1c4fa0:ffffff:50|Édimbourg Grenat:7a1530:ffffff:20|Édimbourg Vert:0a7a3c:ffffff:20|Aberdeen:d71920:ffffff:20|Dundee Orange:f47b20:111111:14|Dundee:14284b:ffffff:11|Motherwell:f9a01b:7a1530:13|Kilmarnock:1c5fb0:ffffff:15|Paisley:111111:ffffff:8|Falkirk:14284b:ffffff:8|Livingston:ffd400:111111:9`),
L('BRA1', 'br', 'Brésil', 'Brésil · Division 1', 80, 3, `Rio Rouge:c8102e:111111:78|São Paulo Vert:0b6e3b:ffffff:43|Rio Noir:111111:ffffff:44|Belo Horizonte Bleu:1c4fa0:ffffff:61|São Paulo Tricolore:ffffff:e2001a:66|Rio Tricolore:7a1530:0b6e3b:78|São Paulo Noir:ffffff:111111:49|Porto Alegre Rouge:e2001a:ffffff:50|Porto Alegre Bleu:1c9ad6:111111:55|Belo Horizonte Noir:111111:ffffff:46|Santos:ffffff:111111:16|Bahia:1c5fb0:e2001a:48|Bragança:ffffff:e2001a:17|Fortaleza:1c4fa0:e2001a:63|Rio Croisé:111111:ffffff:21|Recife:e2001a:111111:32|Fortaleza Noir:111111:ffffff:63|Salvador:e2001a:111111:30|Caxias:0a8f3c:ffffff:19|Mirassol:ffe500:0a8f3c:15`),
L('ARG1', 'ar', 'Argentine', 'Argentine · Division 1', 77, 3, `Buenos Aires Rouge:ffffff:d71920:84|Buenos Aires Bleu:14408c:f9c80e:54|Avellaneda Ciel:8ecae6:ffffff:51|Avellaneda Rouge:d71920:ffffff:42|Almagro:1c3f94:c8102e:48|La Plata Rouge:e2001a:ffffff:32|Liniers:ffffff:1c4fa0:49|Córdoba Bleu:1c3f94:ffffff:57|Rosario Jaune:ffd400:1c3f94:46|Rosario Rouge:e2001a:111111:42|Lanús:7a1530:ffffff:47|La Plata Bleu:14284b:ffffff:26|Parque Patricios:ffffff:e2001a:48|Paternal:e2001a:ffffff:26|Santa Fe:e2001a:ffffff:30|Tucumán:8ecae6:ffffff:35|Mendoza:14408c:111111:42|Banfield:0a8f3c:ffffff:34|Córdoba Ciel:8ecae6:111111:30|Victoria:1c3f94:e2001a:26`),
L('USA1', 'us', 'États-Unis', 'Amérique du Nord · Division 1', 74, 0, `Miami:f4a6c0:111111:25|Los Angeles Noir:111111:c9a227:22|Los Angeles Blanc:ffffff:14284b:27|Cincinnati:f47b20:14284b:26|Columbus:ffe500:111111:20|New York:8ecae6:14284b:28|New York Rouge:e2001a:14284b:25|Seattle:5d9741:1c5fb0:37|Philadelphie:14284b:b19b69:18|Atlanta:a5162c:111111:42|Orlando:5b2a86:ffffff:25|Portland:0b4f30:e9e06a:25|Nashville:ffe500:14284b:30|Charlotte:1a85c8:111111:38|Chicago:c8102e:14284b:24|Vancouver:ffffff:14284b:22|Toronto:b81137:8a8d91:28|Montréal:111111:1c5fb0:19|San Diego:8a8d91:f47b20:35|Austin:0a8f3c:111111:20`),
L('MEX1', 'mx', 'Mexique', 'Mexique · Division 1', 75, 0, `Mexico Jaune:ffe667:14284b:83|Guadalajara:e2001a:ffffff:46|Monterrey:14284b:ffffff:53|Monterrey Jaune:f9a01b:1c4fa0:41|Mexico Bleu:1c4fa0:ffffff:52|Toluca:c8102e:ffffff:30|Mexico Or:c9a227:14284b:48|Pachuca:1c3f94:ffffff:27|León Vert:0a8f3c:ffffff:31|Torreón:0a8f3c:ffffff:30|Tijuana:e2001a:111111:27|Guadalajara Noir:111111:e2001a:55|Aguascalientes:e2001a:ffffff:25|Puebla:ffffff:1c4fa0:51|San Luis:e2001a:1c3f94:25|Querétaro:1c5fb0:111111:33|Mazatlán:5b2a86:111111:25|Juárez:0a8f3c:e2001a:19`),
L('KSA1', 'sa', 'Arabie saoudite', 'Arabie saoudite · Division 1', 78, 0, `Riyad Bleu:1c4fa0:ffffff:26|Riyad Jaune:ffe500:1c3f94:25|Djeddah Jaune:ffd400:111111:62|Djeddah Vert:0a8f3c:ffffff:62|Khobar:e2001a:0a8f3c:15|Dammam:0a7a3c:e2001a:26|Bouraïda:ffd400:111111:25|Riyad Blanc:ffffff:111111:22|Al Hassa:0a8f3c:8ecae6:20|Khamis:e2001a:111111:20|La Mecque:e2001a:ffffff:38|Abha:e2001a:111111:20|Médine:8a1538:ffffff:24|Saihat:f47b20:ffffff:12|Haïl:1c5fb0:ffffff:12|Najran:1c3f94:ffffff:12`),
L('MAR1', 'ma', 'Maroc', 'Maroc · Division 1', 70, 0, `Casablanca Rouge:e2001a:ffffff:45|Casablanca Vert:0a8f3c:ffffff:45|Rabat:111111:ffffff:21|Berkane:f47b20:ffffff:15|Fès:ffd400:111111:45|Rabat Vert:0a7a3c:ffffff:21|Tanger:1c5fb0:ffffff:65|Marrakech:e2001a:ffffff:41|Safi:1c4fa0:e2001a:15|Agadir:e2001a:ffffff:45|Meknès:e2001a:0a8f3c:20|El Jadida:0a8f3c:ffffff:15|Tétouan:e2001a:ffffff:15|Oujda:0a8f3c:ffffff:19|Khouribga:0a8f3c:111111:10|Settat:0a8f3c:ffffff:10`),
L('ALG1', 'dz', 'Algérie', 'Algérie · Division 1', 69, 0, `Alger Rouge:e2001a:0a8f3c:40|Alger Noir:e2001a:111111:10|Alger Blanc:ffffff:e2001a:20|Kabylie:ffd400:0a8f3c:50|Oran:e2001a:ffffff:40|Constantine:0a8f3c:111111:40|Sétif:111111:ffffff:25|Béjaïa:0a8f3c:ffffff:17|Chlef:e2001a:ffffff:30|Biskra:0a8f3c:111111:35|Khenchela:ffffff:111111:8|Akbou:0a8f3c:111111:10|Tlemcen:1c5fb0:ffffff:18|Annaba:e2001a:ffffff:56|Béchar:1c3f94:ffd400:20|Mostaganem:0a8f3c:ffffff:37`),
L('JPN1', 'jp', 'Japon', 'Japon · Division 1', 71, 0, `Kobe:8a1538:ffffff:30|Hiroshima:5b2a86:ffffff:28|Kashima:b8183a:14284b:40|Yokohama:14408c:e2001a:72|Kawasaki:1c9ad6:111111:27|Osaka Bleu:1c4fa0:111111:39|Osaka Rose:e85298:14284b:24|Urawa:e2001a:111111:63|Tokyo:1c3f94:e2001a:49|Machida:14284b:ffd400:15|Nagoya:e2001a:f47b20:44|Kashiwa:ffe500:111111:15|Kyoto:5b2a86:ffffff:21|Fukuoka:14284b:8a8d91:21|Niigata:f47b20:1c5fb0:42|Shizuoka:f47b20:ffffff:20|Okayama:8a1538:14284b:15|Tokyo Vert:0a8f3c:c9a227:49`),
];
// Clubs « réservoirs » : montent quand un pays n'a pas de division inférieure chargée
export const RESERVES = {
  POR1: 'Leiria,Aveiro,Portimão,Viseu,Penafiel,Setúbal,Coimbra,Faro', NED1: 'Tilburg,Arnhem,Venlo,La Haye,Doetinchem,Maastricht,Waalwijk,Den Bosch',
  BEL1: 'Ostende,Courtrai,Beveren,Eupen,Lommel,Seraing', TUR1: 'Bursa,Adana,Sivas,Eskişehir,Denizli,Manisa,Izmir,Mersin', SCO1: 'Perth,Inverness,Dingwall,Dunfermline,Ayr',
  BRA1: 'Curitiba,Goiânia,Cuiabá,Belém,Florianópolis,Campinas,Chapecó,Maceió', ARG1: 'San Juan,Quilmes,Junín,Mar del Plata,Caballito,Salta,Jujuy,Bahía Blanca',
  FRA3: 'Avignon,Brive,Colmar,Bayonne,Calais,Vannes,Toulon,Béziers', ENG3: 'York,Swindon,Gillingham,Notts,Chesterfield,Carlisle,Cheltenham,Burton', ESP3: 'Lorca,Jaén,Cáceres,Numance,Linares,Gandia,Reus,Ségovie',
  ITA3: 'Pistoia,Lucques,Trapani,Piacenza,Varèse,Lecco,Potenza,Latina', GER3: 'Offenbach,Iéna,Lübeck,Meppen,Erfurt,Zwickau,Oldenbourg,Trèves',
};
export const TIERS = { fr: ['FRA1', 'FRA2', 'FRA3'], 'gb-eng': ['ENG1', 'ENG2', 'ENG3'], es: ['ESP1', 'ESP2', 'ESP3'], it: ['ITA1', 'ITA2', 'ITA3'], de: ['GER1', 'GER2', 'GER3'] };
// Places en coupes d'Europe : [Coupe d'Europe, Coupe Continentale, Coupe Alliance]
export const EURO_SLOTS = { ENG1: [5, 2, 1], ESP1: [5, 2, 1], ITA1: [4, 3, 1], GER1: [4, 3, 1], FRA1: [4, 2, 1], POR1: [3, 2, 2], NED1: [3, 2, 2], BEL1: [2, 2, 2], TUR1: [2, 2, 2], SCO1: [1, 2, 2] };
// Clubs européens hors championnats chargés, pour compléter les coupes
export const EURO_EXTRA = `Prague Rouge:cz:73|Prague Grenat:cz:72|Plzeň:cz:70|Copenhague:dk:73|Brøndby:dk:69|Midtjylland:dk:72|Bodø:no:74|Oslo:no:68|Bergen:no:69|Malmö:se:70|Stockholm:se:68|Salzbourg:at:72|Vienne:at:69|Graz:at:71|Bâle:ch:71|Berne:ch:72|Zurich:ch:67|Athènes Vert:gr:72|Le Pirée:gr:76|Athènes Noir:gr:72|Salonique:gr:73|Belgrade Rouge:rs:73|Belgrade Noir:rs:69|Zagreb:hr:72|Split:hr:68|Budapest:hu:71|Varsovie:pl:70|Poznań:pl:69|Cracovie:pl:68|Donetsk:ua:74|Kiev:ua:71|Bucarest:ro:70|Cluj:ro:68|Razgrad:bg:69|Sofia:bg:65|Bratislava:sk:67|Ljubljana:si:66|Maribor:si:65|Nicosie:cy:66|Larnaca:cy:67|Tel Aviv:il:69|Bakou:az:72|Almaty:kz:67|Reykjavik:is:60|Helsinki:fi:62|Dublin:ie:63|Chișinău:md:64|Tirana:al:62|Skopje:mk:61|Erevan:am:63|Tbilissi:ge:64|Riga:lv:63|Kaunas:lt:61|Tallinn:ee:60|Sarajevo:ba:63|Podgorica:me:60|Luxembourg:lu:60|Minsk:by:62`;
// Clubs du reste du monde pour la Coupe du Monde des clubs
export const WORLD_EXTRA = `Le Caire Rouge:eg:76|Le Caire Blanc:eg:72|Tunis:tn:73|Pretoria:za:74|Johannesburg:za:70|Séoul:kr:71|Ulsan:kr:72|Doha:qa:73|Al Aïn:ae:73|Dubaï:ae:71|Téhéran:ir:71|Shanghai:cn:69|Sydney:au:67|Melbourne:au:66|Auckland:nz:60|Montevideo:uy:74|Quito:ec:74|Bogota:co:72|Medellin:co:73|Santiago:cl:71|Asunción:py:72|Lima:pe:70|San José:cr:66|Dakar:sn:66|Abidjan:ci:67|Bamako:ml:64|Kinshasa:cd:66|Luanda:ao:66`;

// Sélections : code|nom|confédération|niveau|culture|couleur1|couleur2
export const NATIONS = `fr|France|EU|89|fr|1d2f6f|ffffff
es|Espagne|EU|89|es|c8102e|ffd400
gb-eng|Angleterre|EU|87|en|ffffff|14284b
de|Allemagne|EU|86|de|ffffff|111111
pt|Portugal|EU|86|pt|b3122a|0a6b3c
nl|Pays-Bas|EU|85|nl|f36c21|ffffff
it|Italie|EU|84|it|1c5fb0|ffffff
be|Belgique|EU|83|be|c8102e|111111
hr|Croatie|EU|82|sl|ffffff|e2001a
dk|Danemark|EU|80|no|c8102e|ffffff
ch|Suisse|EU|80|ch|d71920|ffffff
no|Norvège|EU|81|no|c8102e|14284b
at|Autriche|EU|79|de|d71920|ffffff
tr|Turquie|EU|80|tr|e2001a|ffffff
ua|Ukraine|EU|77|sl|ffd400|1c5fb0
rs|Serbie|EU|77|sl|c8102e|14284b
pl|Pologne|EU|77|pl|ffffff|d71920
se|Suède|EU|78|no|ffd400|1c5fb0
gb-sct|Écosse|EU|76|en|14284b|ffffff
gb-wls|Pays de Galles|EU|75|en|c8102e|ffffff
cz|Tchéquie|EU|76|sl|d71920|1c4fa0
hu|Hongrie|EU|76|hu|c8102e|0a6b3c
gr|Grèce|EU|77|gr|1c5fb0|ffffff
ro|Roumanie|EU|74|ro|ffd400|1c4fa0
sk|Slovaquie|EU|73|sl|1c5fb0|ffffff
si|Slovénie|EU|73|sl|ffffff|0a8f3c
ie|Irlande|EU|73|en|0a8f3c|ffffff
al|Albanie|EU|72|sl|e2001a|111111
ge|Géorgie|EU|74|sl|ffffff|e2001a
ba|Bosnie|EU|72|sl|1c4fa0|ffd400
fi|Finlande|EU|70|no|ffffff|1c5fb0
is|Islande|EU|70|no|1c5fb0|e2001a
gb-nir|Irlande du Nord|EU|69|en|0a8f3c|ffffff
mk|Macédoine du Nord|EU|70|sl|e2001a|ffd400
il|Israël|EU|70|sl|ffffff|1c5fb0
bg|Bulgarie|EU|67|sl|ffffff|0a8f3c
me|Monténégro|EU|68|sl|c8102e|c9a227
xk|Kosovo|EU|71|sl|1c4fa0|ffd400
am|Arménie|EU|66|sl|d71920|1c4fa0
lu|Luxembourg|EU|65|de|e2001a|ffffff
ar|Argentine|SA|89|es|8ecae6|ffffff
br|Brésil|SA|87|br|ffe000|0a7a3c
uy|Uruguay|SA|82|es|7fb8e6|111111
co|Colombie|SA|82|es|ffd400|14284b
ec|Équateur|SA|80|es|ffd400|1c4fa0
py|Paraguay|SA|77|es|d71920|ffffff
cl|Chili|SA|74|es|d71920|1c4fa0
pe|Pérou|SA|73|es|ffffff|d71920
ve|Venezuela|SA|74|es|7a1530|ffd400
bo|Bolivie|SA|69|es|0a8f3c|ffffff
ma|Maroc|AF|84|ar|c1272d|0a6b3c
sn|Sénégal|AF|81|af|ffffff|0a8f3c
eg|Égypte|AF|78|ar|c8102e|111111
ci|Côte d'Ivoire|AF|79|af|f47b20|ffffff
ng|Nigéria|AF|79|ng|0a8f3c|ffffff
dz|Algérie|AF|79|ar|ffffff|0a7a3c
cm|Cameroun|AF|77|af|0a7a3c|d71920
gh|Ghana|AF|75|ng|ffffff|111111
tn|Tunisie|AF|76|ar|ffffff|e2001a
ml|Mali|AF|76|af|ffd400|0a8f3c
cd|RD Congo|AF|76|af|2f86d0|d71920
za|Afrique du Sud|AF|74|ng|ffd400|0a7a3c
bf|Burkina Faso|AF|73|af|0a8f3c|e2001a
cv|Cap-Vert|AF|72|pt|1c4fa0|ffffff
gn|Guinée|AF|71|af|e2001a|ffd400
ga|Gabon|AF|71|af|ffd400|1c4fa0
ao|Angola|AF|71|pt|d71920|111111
zm|Zambie|AF|69|ng|0a8f3c|f47b20
ug|Ouganda|AF|68|ng|e2001a|ffd400
bj|Bénin|AF|69|af|ffd400|0a8f3c
mz|Mozambique|AF|67|pt|c8102e|111111
gq|Guinée équatoriale|AF|68|es|e2001a|ffffff
mr|Mauritanie|AF|66|ar|0a8f3c|ffd400
tz|Tanzanie|AF|65|ng|1c9ad6|111111
km|Comores|AF|66|af|0a8f3c|ffffff
sd|Soudan|AF|65|ar|c8102e|ffffff
jp|Japon|AS|82|jp|1b2a6b|ffffff
kr|Corée du Sud|AS|79|kr|e2001a|111111
ir|Iran|AS|78|ar|ffffff|e2001a
au|Australie|AS|77|en|ffd400|0a7a3c
sa|Arabie saoudite|AS|74|ar|0a7a3c|ffffff
qa|Qatar|AS|74|ar|7a1530|ffffff
uz|Ouzbékistan|AS|75|sl|ffffff|1c9ad6
iq|Irak|AS|72|ar|0a8f3c|ffffff
ae|Émirats arabes unis|AS|72|ar|ffffff|e2001a
jo|Jordanie|AS|72|ar|e2001a|ffffff
om|Oman|AS|69|ar|d71920|0a8f3c
cn|Chine|AS|68|cn|d71920|ffd400
bh|Bahreïn|AS|68|ar|e2001a|ffffff
sy|Syrie|AS|67|ar|c8102e|ffffff
ps|Palestine|AS|67|ar|c8102e|0a8f3c
vn|Viêt Nam|AS|65|cn|d71920|ffd400
th|Thaïlande|AS|66|cn|1c3f94|ffffff
id|Indonésie|AS|67|cn|d71920|ffffff
kg|Kirghizistan|AS|64|sl|d71920|ffd400
kp|Corée du Nord|AS|64|kr|d71920|ffffff
in|Inde|AS|61|in|2f86d0|f47b20
lb|Liban|AS|63|ar|d71920|ffffff
us|États-Unis|NA|79|en|ffffff|1c3f94
mx|Mexique|NA|79|es|0a6b3c|ffffff
ca|Canada|NA|78|en|d71920|ffffff
pa|Panama|NA|74|es|d71920|1c3f94
cr|Costa Rica|NA|73|es|d71920|14284b
jm|Jamaïque|NA|71|en|ffd400|111111
hn|Honduras|NA|69|es|ffffff|1c5fb0
ht|Haïti|NA|69|fr|1c3f94|e2001a
cw|Curaçao|NA|69|nl|1c4fa0|ffd400
gt|Guatemala|NA|67|es|ffffff|8ecae6
sv|Salvador|NA|66|es|1c4fa0|ffffff
tt|Trinité-et-Tobago|NA|66|en|d71920|111111
sr|Suriname|NA|67|nl|ffffff|0a8f3c
do|République dominicaine|NA|63|es|1c4fa0|e2001a
nz|Nouvelle-Zélande|OC|70|en|ffffff|111111
nc|Nouvelle-Calédonie|OC|58|fr|8a8d91|e2001a`.split('\n').map(l => { const [code, name, conf, r, cul, c1, c2] = l.split('|'); return { code, name, conf, r: +r, cul, c1: '#' + c1, c2: '#' + c2 }; });
export const NAT = Object.fromEntries(NATIONS.map(n => [n.code, n]));
export const natName = c => NAT[c]?.name || EXTRA_NAT[c] || c;
const EXTRA_NAT = { cy: 'Chypre', az: 'Azerbaïdjan', kz: 'Kazakhstan', md: 'Moldavie', lv: 'Lettonie', lt: 'Lituanie', ee: 'Estonie', by: 'Biélorussie' };

// Répartition des nationalités par championnat (hors joueurs du pays)
export const ABROAD = ['fr', 'br', 'ar', 'es', 'pt', 'nl', 'de', 'it', 'be', 'hr', 'dk', 'sn', 'ma', 'ci', 'ng', 'dz', 'cm', 'gh', 'ml', 'cd', 'uy', 'co', 'rs', 'no', 'se', 'ch', 'at', 'tr', 'pl', 'ua', 'cz', 'gb-eng', 'gb-sct', 'gb-wls', 'ie', 'jp', 'kr', 'us', 'mx', 'ca', 'ec', 'py', 'cl', 'pe', 've', 'gr', 'ro', 'sk', 'si', 'hu', 'al', 'ge', 'ba', 'xk', 'mk', 'me', 'fi', 'is', 'tn', 'eg', 'bf', 'gn', 'ga', 'cv', 'ao', 'au', 'jm', 'pa', 'cr', 'uz', 'ir', 'il', 'sa', 'za', 'gb-nir', 'ht', 'cw', 'jo', 'iq', 'qa', 'nz', 'am', 'bg', 'lu', 'zm', 'bj', 'mz'];

const N = s => s.split(' ').map(x => x.replace(/_/g, ' '));
export const NAMES = {
  fr: [N('Lucas Hugo Théo Nathan Enzo Mathis Jules Maxime Antoine Baptiste Clément Romain Quentin Valentin Dylan Yanis Axel Florian Bastien Adrien Loïc Kévin Rayan Ilyès Corentin Thibault Gaël Noah Sacha Tom Malo Côme'), N('Marchand Lefort Garnier Rousseau Chevalier Fontaine Bonnet Morel Perrin Renaud Blanchet Caron Delmas Favre Guérin Joly Lacombe Mallet Noël Pichon Roussel Tessier Vidal Barbier Coulon Dumont Fabre Gaillard Hamon Jacquet Keller Leclair Maréchal Navarre Ollier Prévost Rivière Sabatier Traoré Vasseur Diakhaté Kanté-Bris Mendy-Roche Belkacem Cissokho Benhamou Sorel Lagarde Moulin Texier')],
  en: [N('Harry Jack Oliver George Charlie Jacob Alfie Thomas Ryan Callum Lewis Tyler Connor Jamie Kieran Aaron Joshua Reece Nathan Luke Ben Sam Owen Ethan Mason Declan Liam Rhys Toby Finn'), N('Harrison Whitfield Barlow Cartwright Dawson Ellison Fletcher Hartley Holloway Jennings Kirkby Lockwood Marsden Norris Oakley Parkes Radcliffe Sheldon Thornton Underhill Walton Yates Ashworth Bradshaw Crawford Dunmore Everett Fairbanks Gibbs Hadley Iverson Kendrick Langley Mercer Nolan Prescott Redfern Stanton Tillman Wainwright Mackay Drummond Okoro Bailey-Reid')],
  es: [N('Álvaro Pablo Sergio Diego Adrián Javier Carlos Iván Rubén Mario Hugo Marcos Daniel Alejandro Jorge Raúl Víctor Gonzalo Nicolás Facundo Matías Santiago Agustín Bruno Tomás Joaquín Ezequiel Iker Aitor Unai'), N('Navarro Molina Serrano Castaño Ibarra Cordero Vidal Campos Reyes Fuentes Cabrera Herrera Aguilar Lozano Pascual Roldán Salazar Trujillo Valverde Zamora Arroyo Bermúdez Carrasco Duarte Espinosa Figueroa Galindo Hidalgo Iglesias Lorente Medina Nieto Ojeda Paredes Quiroga Rivas Segura Toledo Urrutia Villalba Barrios Correa Giménez Luna Peralta')],
  pt: [N('João Tiago Rui André Gonçalo Diogo Francisco Miguel Nuno Ricardo Rafael Duarte Vasco Afonso Tomás Hélder Edson Fábio Luís Pedro'), N('Almeida Carvalho Ferreira Teixeira Moreira Nogueira Pinheiro Azevedo Barbosa Cardoso Coelho Esteves Figueira Gouveia Lacerda Machado Matos Neves Pacheco Queirós Ramalho Sequeira Tavares Valente Vieira Semedo Varela Monteiro Correia Andrade')],
  br: [N('Gabriel Lucas Matheus Felipe Gustavo Rodrigo Bruno Caio Danilo Éverton Fabrício Igor Jefferson Kauã Leandro Marcelo Otávio Pablo Renan Thiago Vinícius Wesley Yuri Breno Luan Murilo Wendel Ruan'), N('Souza Barreto Camargo Dantas Farias Guedes Hermes Lacerda Macedo Nunes Oliveira Peixoto Queiroz Rezende Santana Tavares Uchoa Vasques Xavier Zanetti Moura Pimentel Brandão Assis Rangel Teles Aragão Valadares Siqueira Bittencourt')],
  it: [N('Lorenzo Matteo Alessandro Andrea Davide Federico Francesco Gabriele Giacomo Luca Marco Nicolò Pietro Riccardo Simone Tommaso Edoardo Filippo Samuele Emanuele'), N('Bellini Carraro De_Santis Esposito Ferrante Galli Lombardi Mancuso Negri Orlandi Pellegri Ricci Santoro Tedesco Valentini Zanon Amato Barone Conti Donati Fabbri Greco Leone Marini Neri Palumbo Rinaldi Sartori Testa Vitali Grassi Moretti')],
  de: [N('Lukas Jonas Felix Leon Maximilian Niklas Tim Florian Jan Moritz Philipp Simon Tobias Julian Fabian David Kai Marius Nico Emil Anton Till'), N('Bergmann Hartmann Köhler Lehmann Schuster Vogt Winkler Zimmer Albrecht Brandt Dietrich Engel Friedrich Graf Hoffmeister Jansen Krüger Lorenz Metzger Neumann Otto Pohl Richter Sauer Thiel Ulrich Wagner Ziegler Baumann Haas Kern Roth')],
  nl: [N('Daan Sem Bram Lars Thijs Jesse Ruben Stijn Tim Niels Joost Koen Mees Luuk Sven Jurre Quinten Jaden Rico'), N('van_Dam de_Boer Bakker Visser Smits Mulder Vermeer van_Leeuwen Dekker Brouwer Hendriks Kuipers Postma van_Rijn Schouten Verbeek Willems Zwart Hoekstra Jonker Koster Maas Prins Tromp Blom Veenstra Oosterhuis Romijn')],
  be: [N('Arthur Louis Jules Senne Wout Milan Thibo Robbe Lars Maxim Jordan Dries Kobe Yari Noah Mathieu Loïc Amadou Zakaria Romeo'), N('Peeters Janssens Claes Goossens Wouters De_Smet Lambert Dubois Leclercq Martens Mertens-Vos Michiels Hermans Lemaire Cools Thys Bogaerts Desmet Van_Damme Renard Collard Baeten Mbala Bakari Verlinden')],
  ch: [N('Luca Noah Dario Fabian Silvan Nico Remo Ruben Marco Yann Leon Cédric Arben Dan Joël Kevin'), N('Müller Meier Schmid Baumgartner Zürcher Frei Huber Aebischer-Roy Suter Moser Gerber Brunner Bianchi Berisha Krasniqi Dubach Steiner Vogel Wyss Zbinden')],
  no: [N('Magnus Emil Oscar Kasper Mikkel Rasmus Henrik Jonas Mathias Sander Tobias Viktor Elias Anton Gustav Lasse Nils Aksel Birk Joakim'), N('Andersen Berg Dahl Eriksen-Lund Fossum Hagen Iversen Johansen Kjær-Holm Larsen Madsen Nygaard Olsen Petersen Rønning Solberg Strand Thomsen Vestergaard Wikström Lindqvist Nyström Sjögren Hedlund Bakke Haugen Koskinen Virtanen')],
  sl: [N('Luka Marko Ivan Filip Nikola Stefan Aleksandar Milan Petar Dušan Josip Matej Tomáš Jakub Adam Andriy Oleksandr Dmytro Arben Giorgi Emir Mirza Davit Ermal Veselin'), N('Petrović Marković Jurić Horvat Babić Kovač Pavlović Vuković Novák Dvořák Svoboda Kučera Zajíc Kravchuk Bondar Shevchuk Melnyk Hoxha Gashi Dzagoev Beridze Lomidze Hadžić Begović Ivanov Dimitrov Stoyanov Krstić Radić Milošević-Rad Šimić Perić Zorić Hrubý Gvozden')],
  pl: [N('Jakub Kacper Szymon Mateusz Bartosz Michał Piotr Paweł Kamil Dawid Adrian Tomasz Wojciech Krzysztof Łukasz'), N('Kowalski Wiśniewski Zieliński-Bor Wójcik Kamiński Nowak Mazur Krawczyk Piotrowski Grabowski Pawlak Michalski Król Wieczorek Jabłoński Majewski Olszewski Stępień Malinowski Dudek')],
  hu: [N('Ádám Bence Dániel Gergő László Máté Péter Tamás Zsolt Márk Attila Balázs'), N('Nagy Kovács Tóth Szabó Horváth Varga Kiss Molnár Németh Farkas Balogh Papp Takács Juhász')],
  gr: [N('Giorgos Kostas Dimitris Nikos Vasilis Christos Panagiotis Thanasis Petros Stelios'), N('Papadakis Nikolaidis Vlachos Makris Georgiou Kostopoulos Ioannidis Samaras-Vas Pappas Karagiannis Oikonomou Alexiou Mavros Zervas')],
  ro: [N('Andrei Alexandru Ionuț Mihai Răzvan Ștefan Florin Bogdan Darius Cristian'), N('Popescu Ionescu Stoica Dumitru Munteanu Marin-Radu Constantin Lungu Neagu Tudor Voicu Barbu')],
  tr: [N('Emre Burak Mert Cenk Kerem Ozan Yusuf Arda Eren Serkan Hakan Umut Berk Kaan Salih Oğuz'), N('Yılmaz Kaya Demir Şahin Çelik Yıldız Aydın Özdemir Arslan Doğan Kılıç Aslan Koç Kurt Özkan Polat Korkmaz Erdoğan-Tan')],
  ar: [N('Youssef Achraf-Ali Hamza Ayoub Bilal Mehdi Karim Nabil Omar Ismaïl Amine Walid Anas Soufiane Khaled Hassan Tarek Mahmoud Salem Saad Fahad Riyad Yassine Sami Adel Zakaria'), N('Benali El_Amrani Bouzid Haddad Mansouri Khelifi Saïdi Zerrouki Belhadj Chaoui Dahmani Fassi Guessoum Hamdi Idrissi Jabri Kadiri Lahlou Mokhtari Naciri Ouali Rahmani Slimani-Kar Tazi Yousfi Zidani Al-Harbi Al-Qahtani Al-Otaibi Farouk Shawky Barakat')],
  af: [N('Amadou Ousmane Ibrahima Moussa Cheikh Abdoulaye Mamadou Seydou Boubacar Issa Lamine Souleymane Aboubakar Adama Bakary Franck Serge Christian Junior Hervé Arnaud Eric'), N('Diallo Traoré Koné Coulibaly Sow Diop Fall Ndiaye Sarr Camara Bamba Ouattara Kouassi Sangaré Touré Keïta Cissé Diarra Doumbia Konaté Mbemba Ngoma Ilunga Tchatchoua Ebongue Nkoulou-Ada Mvondo Boka Yao Zoungrana Gueye Faye Badji')],
  ng: [N('Emmanuel Samuel Victor Joseph Daniel Moses Kelechi Chidi Ahmed Kwame Kofi Emeka Tunde Ikechi Thabo Sipho Themba Isaac Prince Bright'), N('Okafor Adeyemi Balogun Eze Nwosu Okonkwo Obi Adebayo Ogunleye Mensah Boateng-Osei Owusu Asante Appiah Amoah Dlamini Mokoena Nkosi Zulu Khumalo Mwale Banda Onyango Ibekwe Uche')],
  jp: [N('Haruto Yuto Sota Ren Kaito Daiki Takumi Shun Ryota Kenta Yuki Kazuki Hiroto Naoki Riku Tsubasa-Jin'), N('Tanaka Suzuki Takahashi Watanabe Yamamoto Nakamura Kobayashi Saito Kato Yoshida Yamada Sasaki Matsumoto Inoue Kimura Hayashi Shimizu Mori Abe Ikeda')],
  kr: [N('Min-jun Seo-jun Do-yun Ji-ho Jun-seo Hyun-woo Sung-min Tae-yang Jae-won Dong-hyun Woo-jin Seung-ho'), N('Kim Lee Park Choi Jung Kang Cho Yoon Jang Lim Han Oh Seo Shin Kwon Hwang')],
  cn: [N('Wei Jun Hao Lei Ming Tao Peng Bo Long Minh Duc Somchai Agus Budi Rizky'), N('Wang Li Zhang Liu Chen Yang Zhao Wu Zhou Xu Nguyen Tran Pham Santoso Wijaya Srisai')],
  in: [N('Arjun Rahul Sandeep Anirudh Vikram Rohit Manvir Ashish'), N('Singh Kumar Sharma Das Nair Thapa Chaudhary Bose Fernandes Rao')],
};
export const TV = { FRA1: 26, ENG1: 95, ESP1: 48, ITA1: 40, GER1: 46, POR1: 12, NED1: 10, BEL1: 8, TUR1: 14, SCO1: 5, BRA1: 18, ARG1: 7, USA1: 12, MEX1: 11, KSA1: 25, MAR1: 2, ALG1: 1.6, JPN1: 7, FRA2: 6, ENG2: 22, ESP2: 7, ITA2: 6, GER2: 9, FRA3: 1, ENG3: 3.5, ESP3: 1.2, ITA3: 1.2, GER3: 2 };
