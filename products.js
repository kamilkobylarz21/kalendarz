// Podstawowa baza produktów. Wartości typowe na 100 g (napoje: na 100 ml), potrawy gotowe to szacunek.
// Wiersz: nazwa | kcal | białko | tłuszcz | węglowodany | porcje "nazwa gramy", po średniku.
window.PRODUCTS = `
Skyr naturalny|64|11|0|4|porcja 150;łyżka 25
Twaróg półtłusty|128|18|4.5|3.5|pół kostki 125;kostka 250
Twaróg chudy|99|20|0.5|3.5|pół kostki 125;kostka 250
Twaróg tłusty|175|17.5|10|3.5|pół kostki 125
Serek wiejski|97|11|5|2|kubek 200;kubek mały 150
Serek wiejski lekki|81|11.5|3|2|kubek 200;kubek mały 150
Jogurt naturalny 2%|60|4.5|2|6|kubek 150;łyżka 25
Jogurt grecki 10%|122|4|10|4|kubek 150;łyżka 25
Kefir 2%|51|3.4|2|4.7|szklanka 250
Maślanka|37|3.2|0.5|4.6|szklanka 250
Mleko 0,5%|38|3.5|0.5|4.9|szklanka 250
Mleko 2%|50|3.4|2|4.9|szklanka 250
Mleko 3,2%|61|3.3|3.2|4.8|szklanka 250
Napój owsiany|46|1|1.5|6.7|szklanka 250
Ser żółty gouda|354|25|27|2|plaster 20
Mozzarella|255|18|19.5|1.5|kulka 125
Mozzarella light|165|20|9|1.5|kulka 125
Feta|264|16|21.5|1|porcja 50
Parmezan|398|33|29|0|łyżka 10
Camembert|297|20|24|0.5|porcja 30
Serek śmietankowy|224|5.5|21|3|łyżka 20
Masło|748|0.7|82.5|0.7|łyżeczka 5;łyżka 14
Śmietana 18%|186|2.5|18|3.6|łyżka 20
Śmietanka 30%|290|2.2|30|3.1|łyżka 15
Jajko|140|12.5|9.7|0.6|szt. M 56;szt. L 62
Białko jaja|48|10.9|0.2|0.7|szt. 35
Odżywka białkowa WPC|395|78|6|8|miarka 30
Izolat białka WPI|370|87|1|2.5|miarka 30
Pierś z kurczaka, surowa|106|23|1.5|0|porcja 150;porcja 200
Pierś z kurczaka, grillowana|157|31|3.6|0|porcja 120
Udko z kurczaka bez skóry, surowe|123|19.5|5|0|porcja 150
Pierś z indyka, surowa|106|24|1|0|porcja 150;porcja 200
Mięso mielone z indyka|130|19|6|0|porcja 150
Mięso mielone wołowe 5%|129|21|5|0|porcja 150
Mięso mielone wieprzowo-wołowe|228|17.5|17.5|0|porcja 150
Wołowina chuda, surowa|119|21.5|3.6|0|porcja 150
Antrykot wołowy, surowy|213|19.5|15|0|stek 250
Schab, surowy|129|22|4.5|0|porcja 150
Polędwiczka wieprzowa, surowa|110|21.5|2.7|0|porcja 150
Karkówka, surowa|205|17.5|15|0|porcja 150
Szynka drobiowa, wędlina|100|19|2|1.5|plaster 15
Szynka wieprzowa gotowana|110|18.5|3.5|1|plaster 20
Kiełbasa śląska|211|17|15.5|1|szt. 100
Kabanosy|470|26|40|1.5|szt. 25
Parówki z szynki|230|14|18.5|2|szt. 50
Boczek wędzony|340|16|30.5|0.5|plaster 15
Łosoś, surowy|197|20|13|0|filet 150
Łosoś wędzony|162|21.5|8.4|0|porcja 50;opakowanie 100
Dorsz, surowy|78|17.7|0.7|0|filet 200
Pstrąg, surowy|116|20|4|0|filet 150
Tuńczyk w sosie własnym, odsączony|108|25|0.8|0|puszka 120
Tuńczyk w oleju, odsączony|190|26|9.5|0|puszka 120
Makrela wędzona|222|20.7|15.5|0|porcja 100
Śledź w oleju|298|16|26|0|porcja 80
Krewetki|85|19|0.8|0.5|porcja 125
Tofu|140|14|8.5|2|pół kostki 90
Płatki owsiane|372|13|7|59|porcja 50;łyżka 10
Musli|367|9|7|63|porcja 50
Granola|450|9|17|62|porcja 50
Płatki kukurydziane|378|7|0.9|84|porcja 30
Ryż biały, suchy|349|7|0.7|78|woreczek 100;pół woreczka 50
Ryż biały, ugotowany|129|2.7|0.3|28|porcja 180
Ryż basmati, suchy|350|8|0.9|77|porcja 75
Ryż brązowy, suchy|354|7.5|2.7|73|woreczek 100
Makaron, suchy|353|12|1.5|71|porcja 100
Makaron, ugotowany|150|5|0.6|30|porcja 220
Makaron pełnoziarnisty, suchy|343|13.5|2.5|62|porcja 100
Kasza gryczana, sucha|345|12.5|3|64|woreczek 100
Kasza jaglana, sucha|355|11|3|69|porcja 50
Kasza jęczmienna, sucha|343|9|1.5|69|woreczek 100
Kasza bulgur, sucha|345|12|1.5|66|porcja 75
Kuskus, suchy|355|12.5|1.5|71|porcja 75
Komosa ryżowa, sucha|360|14|6|58|porcja 75
Mąka pszenna|346|10|1|73|łyżka 12
Ziemniaki, surowe|78|2|0.1|17|średni 90;porcja 300
Ziemniaki, gotowane|77|1.8|0.1|17|porcja 250
Bataty, surowe|82|1.6|0.1|17|średni 200
Frytki pieczone|170|2.8|6|26|porcja 150
Gnocchi|165|3.8|0.5|35|porcja 200
Chleb żytni|227|6|1.5|45|kromka 40
Chleb razowy|215|6|1.5|41|kromka 45
Chleb pszenny|250|8.5|1.5|49|kromka 35
Chleb tostowy|266|8|4|48|kromka 25
Bułka kajzerka|275|9|2|54|szt. 55
Bułka grahamka|256|9.5|2|47|szt. 70
Bagietka|270|9|1.5|54|porcja 60
Croissant|410|8|22|45|szt. 60
Tortilla pszenna|310|8.5|7.5|51|szt. 62
Wafle ryżowe|385|8|3|80|szt. 10
Pieczywo chrupkie żytnie|346|10|1.5|66|kromka 10
Ciecierzyca z puszki|125|7|2.3|16|porcja 120
Fasola czerwona z puszki|103|7.5|0.6|13.5|porcja 120
Soczewica czerwona, sucha|343|24|1.5|53|porcja 50
Kukurydza z puszki|84|2.8|1.3|14|porcja 70
Groszek z puszki|72|5|0.5|10|porcja 70
Hummus|289|7|23|11|łyżka 25
Warzywa mieszane|32|1.3|0.2|5|porcja 200
Pomidor|19|0.9|0.2|2.9|szt. 120
Pomidorki koktajlowe|22|1|0.2|3.5|szt. 15
Passata pomidorowa|32|1.4|0.2|5.5|szklanka 250
Ogórek|14|0.7|0.1|2.4|szt. 180
Ogórek kiszony|12|1|0.1|1.5|szt. 70
Papryka czerwona|31|1|0.3|5|szt. 180
Marchew|37|0.9|0.2|7|szt. 80
Cebula|35|1.3|0.1|6.5|szt. 100
Brokuł|33|3|0.4|3|porcja 200
Kalafior|26|2|0.3|2.6|porcja 200
Szpinak|23|2.6|0.4|1.2|garść 25
Sałata, mix sałat|14|1.3|0.2|1.4|garść 25
Cukinia|18|1.2|0.3|2.1|szt. 300
Fasolka szparagowa|31|2|0.2|4|porcja 150
Pieczarki|24|2.7|0.4|1.5|szt. 20
Burak|40|1.6|0.1|7|szt. 120
Kapusta kiszona|19|1|0.2|2|porcja 100
Rzodkiewka|16|0.7|0.1|2|szt. 15
Awokado|167|2|15.3|2|pół 70;szt. 140
Oliwki zielone|145|1|15|0.5|szt. 4
Banan|91|1|0.3|21|szt. 120
Jabłko|53|0.4|0.3|12|szt. 180
Gruszka|58|0.4|0.1|12.5|szt. 170
Pomarańcza|46|0.9|0.1|9|szt. 200
Mandarynka|47|0.8|0.2|10|szt. 70
Kiwi|61|1.1|0.5|11.7|szt. 75
Winogrona|71|0.6|0.2|17|garść 80
Truskawki|33|0.7|0.3|6|garść 80
Borówki|58|0.7|0.3|12|garść 50
Maliny|46|1.2|0.5|6|garść 60
Mango|63|0.8|0.4|13.5|szt. 200
Ananas|53|0.5|0.1|12|plaster 80
Arbuz|33|0.6|0.2|7.4|plaster 250
Śliwki|47|0.7|0.3|10|szt. 45
Brzoskwinia|42|0.9|0.3|8.5|szt. 120
Daktyle suszone|295|2.5|0.4|67|szt. 8
Rodzynki|311|3|0.5|72|łyżka 15
Żurawina suszona|325|0.2|1|78|łyżka 12
Masło orzechowe|620|26|50|14|łyżeczka 10;łyżka 20
Migdały|595|21|50|9|garść 30
Orzechy włoskie|680|15|65|7|garść 30
Orzechy nerkowca|588|18|45|27|garść 30
Orzechy laskowe|655|15|61|7|garść 30
Orzeszki ziemne|605|26|49|12|garść 30
Pestki dyni|588|30|47|9|łyżka 10
Pestki słonecznika|602|21|51|11|łyżka 10
Siemię lniane|512|18|42|2|łyżka 10
Nasiona chia|435|17|31|5|łyżka 12
Oliwa z oliwek|900|0|100|0|łyżeczka 5;łyżka 10
Olej rzepakowy|900|0|100|0|łyżeczka 5;łyżka 10
Majonez|697|1.2|76|2|łyżka 25
Ketchup|108|1.2|0.1|25|łyżka 20
Musztarda|122|6|7|7|łyżeczka 10
Pesto|460|5|46|6|łyżka 20
Sos sojowy|58|8|0|6|łyżka 15
Sos czosnkowy|349|1.5|35|7|łyżka 25
Dżem|238|0.4|0.2|58|łyżeczka 12;łyżka 25
Miód|320|0.3|0|79.5|łyżeczka 12;łyżka 25
Cukier|400|0|0|100|łyżeczka 5
Krem orzechowo-kakaowy|539|6.3|31|57.5|łyżka 20
Czekolada gorzka 70%|576|8|42|36|kostka 10
Czekolada mleczna|537|7|31|57|kostka 5;tabliczka 100
Baton proteinowy|365|33|11|35|szt. 55
Lody waniliowe|205|3.5|11|23|gałka 60
Herbatniki|440|7|12|75|szt. 7
Chipsy ziemniaczane|535|6|33|52|garść 30
Sernik|319|8|18|31|kawałek 130
Szarlotka|266|3|10|41|kawałek 150
Drożdżówka|328|7|11|50|szt. 100
Pączek|390|6.5|19|48|szt. 70
Pizza margherita|251|10.5|9|31|kawałek 60;cała 420
Pierogi ruskie|190|6|5|30|szt. 35
Pierogi z mięsem|214|9.5|7|28|szt. 35
Kebab w tortilli|215|11|10|20|porcja 400
Burger wołowy|245|13|13|19|szt. 300
Sushi, mix|149|5.5|3|25|szt. 25
Kotlet schabowy|271|20|16|12|szt. 150
Placki ziemniaczane|219|4|11|26|szt. 70
Naleśniki z serem|199|9|7|25|szt. 130
Bigos|111|7|7|4|porcja 300
Leczo|69|3|4|5|porcja 350
Rosół z makaronem|46|3|1.5|5|talerz 350
Zupa pomidorowa z makaronem|56|2|2|7.5|talerz 350
Żurek|74|3|4.5|5.5|talerz 350
Kawa z mlekiem, latte|43|2.8|1.7|4|duża 300;mała 200
Sok pomarańczowy|44|0.7|0.1|10|szklanka 250
Cola|42|0|0|10.6|szklanka 250;puszka 330
Cola zero|0|0|0|0|puszka 330
Izotonik|24|0|0|6|butelka 500;bidon 750
Żel energetyczny|260|0|0|65|szt. 40
Piwo jasne|42|0.5|0|3.5|butelka 500;małe 330
Piwo bezalkoholowe|25|0.4|0|5.5|butelka 500
Wino czerwone wytrawne|83|0.1|0|0.6|kieliszek 150
Wino białe wytrawne|80|0.1|0|1|kieliszek 150
Wódka 40%|222|0|0|0|kieliszek 40
`.trim().split('\n').map(l => {
  const [name, kcal, b, t, w, por] = l.split('|');
  return { name, kcal: +kcal, b: +b, t: +t, w: +w, por: (por || '').split(';').filter(Boolean).map(x => { const i = x.lastIndexOf(' '); return [x.slice(0, i), +x.slice(i + 1)]; }) };
});
