// Tanda 2: artículos, pronombres y posesivos, this/that, contables. Uso: node batch2.js <topics.json>
const { topic, C, T, E, P, O, M, R, save } = require("./lib");
const N = "(nothing)";

// ================= ARTICLES =================
topic("articles", "A, an, the or nothing", "When to use a, an, the, and when English uses no article at all.",
  [
    "A / an: con una cosa **singular** que se **cuenta**, cuando es una cualquiera o sale por primera vez. **An** delante de **sonido** de vocal. || I've got **a** car. || She's **an** engineer. || **an** hour, pero **a** university (suena «yu»).",
    "Profesiones: en inglés llevan **a / an** (en español no). || My dad is **a** teacher. (~~My dad is teacher.~~) || I want to be **an** actor.",
    "The: cuando **ya se sabe cuál** (ya se dijo, o solo hay uno). || I bought a dress. **The** dress is red. || **The** sun is hot. || Close **the** door, please.",
    "Sin artículo: al hablar **en general** con plurales e incontables. || I like **music**. (~~I like the music.~~ en general) || **Dogs** are friendly. || **Money** isn't everything.",
    "Tampoco llevan: **comidas** (have breakfast), **deportes** (play football), **idiomas** (speak English), **at home / at work / to school / to bed / by bus**, y casi todos los **países y ciudades**. || We have **lunch** at two. || She goes to **work** by **bus**. || Pero: **the** USA, **the** UK.",
    "Sí llevan the: **instrumentos** (play the piano) y lugares como **the cinema**, **the beach**, **the sea**, **the radio**. || He plays **the** guitar. || Let's go to **the** beach.",
  ],
  [
    "A / an: with a **singular** thing you can **count**, when it's any one or it's the first time you mention it. **An** before a vowel **sound**. || I've got **a** car. || She's **an** engineer. || **an** hour, but **a** university (it sounds like «you»).",
    "Jobs: in English they take **a / an** (Spanish doesn't use one). || My dad is **a** teacher. (~~My dad is teacher.~~) || I want to be **an** actor.",
    "The: when **we know which one** (it was mentioned, or there's only one). || I bought a dress. **The** dress is red. || **The** sun is hot. || Close **the** door, please.",
    "No article: when you talk **in general** with plurals and uncountables. || I like **music**. (~~I like the music.~~ in general) || **Dogs** are friendly. || **Money** isn't everything.",
    "Also no article: **meals** (have breakfast), **sports** (play football), **languages** (speak English), **at home / at work / to school / to bed / by bus**, and most **countries and cities**. || We have **lunch** at two. || She goes to **work** by **bus**. || But: **the** USA, **the** UK.",
    "These take the: **instruments** (play the piano) and places like **the cinema**, **the beach**, **the sea**, **the radio**. || He plays **the** guitar. || Let's go to **the** beach.",
  ]);
C("E", "I've got ___ dog.", ["a", "an", N], "Dog empieza por sonido de consonante: a.", "Dog starts with a consonant sound: a.");
C("E", "She's ___ engineer.", ["an", "a", N], "Profesión con a/an; engineer empieza por vocal: an.", "Jobs take a/an; engineer starts with a vowel: an.");
C("E", "My dad is ___ teacher.", ["a", "an", N], "Las profesiones llevan a/an en inglés.", "Jobs take a/an in English.");
C("E", "It takes ___ hour.", ["an", "a", N], "Hour suena «aur» (la h no suena): an.", "In hour the h is silent: an.");
C("E", "I like ___ music.", [N, "the", "a"], "En general (la música en general): sin artículo.", "In general (music in general): no article.");
C("E", "___ sun is very hot today.", ["The", "A", N], "Solo hay un sol: the.", "There's only one sun: the.");
C("E", "Can you close ___ door, please?", ["the", "a", "an"], "Los dos sabéis qué puerta: the.", "You both know which door: the.");
C("E", "I play ___ football on Saturdays.", [N, "the", "a"], "Los deportes no llevan artículo.", "Sports take no article.");
C("E", "We go to ___ school by bus.", [N, "the", "a"], "To school (a estudiar) va sin artículo.", "To school (to study) has no article.");
T("E", "I've got ___ umbrella. (a / an)", ["an"], "Umbrella empieza por vocal: an.", "Umbrella starts with a vowel: an.");
T("E", "He is ___ doctor. (a / an)", ["a"], "Profesión: a doctor.", "A job: a doctor.");
T("E", "I want ___ apple. (a / an)", ["an"], "Apple empieza por vocal: an.", "Apple starts with a vowel: an.");
T("E", "She has ___ big house. (a / an)", ["a"], "Se mira la palabra siguiente: big empieza por consonante, a.", "Look at the next word: big starts with a consonant, a.");
T("E", "Can you pass me ___ salt, please? (a / the)", ["the"], "La sal que está en la mesa (ya sabéis cuál): the.", "The salt on the table (you know which): the.");
E("E", "She is a engineer.", "a", "Delante de vocal: an engineer.", "Before a vowel: an engineer.");
E("E", "He plays the football.", "the", "Los deportes van sin the: He plays football.", "Sports have no the: He plays football.");
P("E", ["She's a doctor.", "She's doctor.", "She's an doctor."], "Profesión con a: She's a doctor.", "A job with a: She's a doctor.");
P("E", ["I have breakfast at eight.", "I have the breakfast at eight.", "I have a breakfast at eight."], "Las comidas van sin artículo.", "Meals have no article.");
O("E", "My sister is an artist.", "Profesión con an (artist empieza por vocal).", "A job with an (artist starts with a vowel).");
R("E", "This is egg. (Add a or an.)", ["This is an egg."], "Egg empieza por vocal: an egg.", "Egg starts with a vowel: an egg.");

C("M", "I bought a shirt and a jacket. ___ jacket was expensive.", ["The", "A", N], "Ya se ha dicho qué chaqueta: the.", "We already know which jacket: the.");
C("M", "___ dogs are friendly animals.", [N, "The", "A"], "Los perros en general: sin artículo.", "Dogs in general: no article.");
C("M", "She plays ___ piano very well.", ["the", "a", N], "Los instrumentos llevan the.", "Instruments take the.");
C("M", "Let's go to ___ beach!", ["the", N, "an"], "Go to the beach (con the).", "Go to the beach (with the).");
C("M", "We have ___ lunch at two.", [N, "the", "a"], "Las comidas van sin artículo.", "Meals have no article.");
C("M", "He goes to ___ bed at eleven.", [N, "the", "a"], "Go to bed (a dormir) va sin artículo.", "Go to bed (to sleep) has no article.");
C("M", "It's ___ university in the north.", ["a", "an", N], "University suena «yu» (consonante): a.", "University starts with a «you» sound (a consonant): a.");
C("M", "I'm going to ___ cinema tonight.", ["the", "a", N], "Go to the cinema (con the).", "Go to the cinema (with the).");
C("M", "She speaks ___ English and French.", [N, "the", "an"], "Los idiomas van sin artículo.", "Languages have no article.");
T("M", "There's a cat in the garden. ___ cat is black. (a / the)", ["The"], "Segunda vez que se nombra: the.", "The second time you mention it: the.");
T("M", "My brother wants to be ___ engineer. (a / an)", ["an"], "Engineer empieza por vocal: an.", "Engineer starts with a vowel: an.");
T("M", "Do you listen to ___ radio? (a / the)", ["the"], "Listen to the radio (con the).", "Listen to the radio (with the).");
T("M", "He's ___ honest man. (a / an)", ["an"], "En honest la h no suena: an.", "In honest the h is silent: an.");
T("M", "What ___ beautiful day! (a / an)", ["a"], "What a + adjetivo + nombre singular: what a beautiful day.", "What a + adjective + singular noun: what a beautiful day.");
E("M", "I go to the work by car.", "the", "Go to work va sin the.", "Go to work has no the.");
E("M", "She is an university student.", "an", "University suena «yu»: a university.", "University starts with a «you» sound: a university.");
P("M", ["I'm a student.", "I'm student.", "I'm an student."], "Con profesiones y ocupaciones: a student.", "With jobs and roles: a student.");
P("M", ["She goes to school by bus.", "She goes to the school by the bus.", "She goes to school by the bus."], "To school y by bus, sin artículo.", "To school and by bus, no article.");
O("M", "He plays the guitar in a band.", "Play the + instrumento; a band (una cualquiera).", "Play the + instrument; a band (any one).");
R("M", "She's lawyer. (Add the missing word.)", ["She's a lawyer.", "She is a lawyer."], "Profesión con a: She's a lawyer.", "A job with a: She's a lawyer.");

C("H", "___ life is short.", [N, "The", "A"], "La vida en general: sin artículo.", "Life in general: no article.");
C("H", "I'd like to visit ___ United States.", ["the", N, "a"], "Los países con States, Kingdom... llevan the: the United States.", "Countries with States, Kingdom... take the: the United States.");
C("H", "She lives in ___ Spain.", [N, "the", "a"], "Casi todos los países van sin artículo.", "Most countries have no article.");
C("H", "___ money can't buy happiness.", [N, "The", "A"], "El dinero en general: sin artículo.", "Money in general: no article.");
C("H", "My uncle is ___ MP.", ["an", "a", N], "MP se lee «em-pi»: empieza por sonido de vocal, an.", "MP is read «em-pee»: it starts with a vowel sound, an.");
C("H", "I have ___ breakfast at seven.", [N, "the", "a"], "Las comidas van sin artículo.", "Meals have no article.");
C("H", "I go swimming twice ___ week.", ["a", "the", N], "Frecuencia: twice a week (dos veces por semana).", "Frequency: twice a week.");
C("H", "She's ___ best student in the class.", ["the", "a", N], "Superlativo: the best.", "Superlative: the best.");
C("H", "We had ___ dinner at a lovely restaurant last night.", [N, "the", "an"], "Las comidas van sin artículo (aunque se coma fuera).", "Meals have no article (even when you eat out).");
T("H", "What ___ awful day! (a / an)", ["an"], "Awful empieza por vocal: an.", "Awful starts with a vowel: an.");
T("H", "___ rich should pay more taxes. (the / a)", ["The"], "The + adjetivo = un grupo de personas: the rich (los ricos).", "The + adjective = a group of people: the rich.");
T("H", "It's ___ one-way street. (a / an)", ["a"], "One suena «wan» (consonante): a.", "One starts with a «w» sound: a.");
T("H", "She's ___ European citizen. (a / an)", ["a"], "European suena «yu»: a.", "European starts with a «you» sound: a.");
T("H", "This is ___ easiest exercise in the book. (a / the)", ["the"], "Superlativo: the easiest.", "Superlative: the easiest.");
E("H", "I love the nature.", "the", "La naturaleza en general: I love nature.", "Nature in general: I love nature.");
E("H", "She went to the bed early.", "the", "Go to bed (a dormir) va sin the.", "Go to bed (to sleep) has no the.");
E("H", "He's a honest man.", "a", "En honest la h no suena: an honest man.", "In honest the h is silent: an honest man.");
P("H", ["Life is hard.", "The life is hard.", "A life is hard."], "La vida en general: sin artículo.", "Life in general: no article.");
P("H", ["I'm going to the dentist.", "I'm going to dentist.", "I'm going to an dentist."], "Go to the dentist / the doctor (con the).", "Go to the dentist / the doctor (with the).");
O("H", "She has a hundred euros.", "A hundred = cien.", "A hundred = 100.");
R("H", "Children love the chocolate. (Correct the sentence.)", ["Children love chocolate."], "Chocolate en general: sin the.", "Chocolate in general: no the.");

// ================= PRONOUNS AND POSSESSIVES =================
topic("pronouns-possessives", "I, me, my, mine and 's", "Subject and object pronouns, my and mine, his or her, and Tom's.",
  [
    "Sujeto: **I, you, he, she, it, we, they**: hacen la acción y van **antes** del verbo. || **She** works here. || **They** live in Lima.",
    "Objeto: **me, you, him, her, it, us, them**: reciben la acción y van **después** del verbo o de una preposición. || Call **me**. || I love **her**. || Come with **us**. (~~Come with we.~~)",
    "Posesivo + cosa: **my, your, his, her, its, our, their** + nombre. No cambian en plural. || **my** books (~~mys books~~) || **their** car || **her** brother",
    "His o her: depende de **quién tiene** la cosa, no de la cosa. || Tom and **his** sister. || Anna and **her** brother. (~~Anna and his brother.~~)",
    "Posesivo sin cosa: **mine, yours, his, hers, ours, theirs**, sin nombre detrás. || This bag is **mine**. || Is this pen **yours**? || (~~This is mine bag.~~)",
    "'s: **Tom's** car (el coche de Tom); con un plural en -s solo el apóstrofo: my **parents'** house. **Its** (de ello) no lleva apóstrofo; **it's** = it is. || **Laura's** phone || The dog wagged **its** tail. || **It's** late.",
  ],
  [
    "Subject: **I, you, he, she, it, we, they**: they do the action and go **before** the verb. || **She** works here. || **They** live in Lima.",
    "Object: **me, you, him, her, it, us, them**: they receive the action and go **after** the verb or a preposition. || Call **me**. || I love **her**. || Come with **us**. (~~Come with we.~~)",
    "Possessive + thing: **my, your, his, her, its, our, their** + noun. They don't change in the plural. || **my** books (~~mys books~~) || **their** car || **her** brother",
    "His or her: it depends on **who owns** the thing, not on the thing. || Tom and **his** sister. || Anna and **her** brother. (~~Anna and his brother.~~)",
    "Possessive with no noun: **mine, yours, his, hers, ours, theirs**, with nothing after them. || This bag is **mine**. || Is this pen **yours**? || (~~This is mine bag.~~)",
    "'s: **Tom's** car; with a plural ending in -s, just the apostrophe: my **parents'** house. **Its** (belonging to it) has no apostrophe; **it's** = it is. || **Laura's** phone || The dog wagged **its** tail. || **It's** late.",
  ]);
C("E", "___ is my friend Tom.", ["He", "Him", "His"], "Antes del verbo va el sujeto: he.", "Before the verb use the subject: he.");
C("E", "Can you help ___?", ["me", "I", "my"], "Después del verbo va el objeto: me.", "After the verb use the object: me.");
C("E", "This is ___ brother.", ["my", "me", "I"], "Delante de una cosa/persona: my.", "Before a noun: my.");
C("E", "I like ___. She's very nice.", ["her", "she", "hers"], "Objeto de she: her.", "Object of she: her.");
C("E", "___ live in Madrid.", ["We", "Us", "Our"], "Antes del verbo va el sujeto: we.", "Before the verb use the subject: we.");
C("E", "Is this ___ phone?", ["your", "you", "yours"], "Delante de phone: your.", "Before phone: your.");
C("E", "Anna loves ___ cat.", ["her", "his", "she"], "El gato es de Anna (ella): her.", "The cat is Anna's (she): her.");
C("E", "Tom is with ___ dad.", ["his", "her", "him"], "El padre es de Tom (él): his.", "The dad is Tom's (he): his.");
C("E", "Where are ___ keys? I can't find them.", ["my", "me", "mine"], "Delante de keys: my.", "Before keys: my.");
T("E", "Look at ___! (they → object)", ["them"], "Objeto de they: them.", "Object of they: them.");
T("E", "___ name is Pablo. (I → possessive)", ["My"], "Posesivo de I: my.", "Possessive of I: my.");
T("E", "Give ___ the ball. (he → object)", ["him"], "Objeto de he: him.", "Object of he: him.");
T("E", "We love ___ house. (we → possessive)", ["our"], "Posesivo de we: our.", "Possessive of we: our.");
T("E", "___ are very happy. (they → subject)", ["They"], "Sujeto: they.", "Subject: they.");
E("E", "Me am tired.", "Me", "Antes del verbo va el sujeto: I am tired.", "Before the verb use the subject: I am tired.");
E("E", "She is with he.", "he", "Después de una preposición va el objeto: with him.", "After a preposition use the object: with him.");
P("E", ["This is our car.", "This is us car.", "This is we car."], "Delante de car: our.", "Before car: our.");
P("E", ["Can you call me?", "Can you call I?", "Can you call my?"], "Después del verbo: me.", "After the verb: me.");
O("E", "Is this your bag?", "Your + bag.", "Your + bag.");
R("E", "This is the car of my dad. (Use 's.)", ["This is my dad's car."], "El coche de mi padre = my dad's car.", "My dad's car is more natural than the car of my dad.");

C("M", "This bag isn't mine. It's ___.", ["hers", "her", "she"], "Sin nombre detrás: hers.", "With no noun after it: hers.");
C("M", "Is this pen ___?", ["yours", "your", "you"], "Sin nombre detrás: yours.", "With no noun after it: yours.");
C("M", "That's my brother and ___ wife.", ["his", "her", "him"], "La mujer es de mi hermano (él): his.", "The wife is my brother's (he): his.");
C("M", "My sister and ___ husband live in Rome.", ["her", "his", "she"], "El marido es de mi hermana (ella): her.", "The husband is my sister's (she): her.");
C("M", "The dog is eating ___ food.", ["its", "it's", "his"], "De ello (el perro): its, sin apóstrofo. It's = it is.", "Belonging to it (the dog): its, no apostrophe. It's = it is.");
C("M", "We're going to ___ house for dinner.", ["their", "there", "they're"], "Their = de ellos. There = allí. They're = they are.", "Their = belonging to them. There = in that place. They're = they are.");
C("M", "___ parents' house is big.", ["My", "Me", "Mine"], "Delante de parents: my.", "Before parents: my.");
C("M", "Can you sit next to ___?", ["us", "we", "our"], "Después de next to (preposición): us.", "After next to (a preposition): us.");
C("M", "These books are ___.", ["ours", "our", "us"], "Sin nombre detrás: ours.", "With no noun after it: ours.");
T("M", "This is Laura___ phone. (write the ending)", ["'s"], "El teléfono de Laura: Laura's.", "Laura's phone.");
T("M", "This car is ___. (I, without a noun)", ["mine"], "Sin nombre detrás: mine.", "With no noun after it: mine.");
T("M", "The children love ___ teacher. (they)", ["their"], "Posesivo de they: their.", "Possessive of they: their.");
T("M", "___ late! We need to go. (it is, short)", ["It's"], "It is = it's (con apóstrofo).", "It is = it's (with an apostrophe).");
T("M", "Is that coat ___ or mine? (you, without a noun)", ["yours"], "Sin nombre detrás: yours.", "With no noun after it: yours.");
E("M", "This is mine car.", "mine", "Delante de car: my car. Mine va solo.", "Before car: my car. Mine goes alone.");
E("M", "Anna called his mother.", "his", "La madre es de Anna (ella): her mother.", "The mother is Anna's (she): her mother.");
E("M", "The cat is cleaning it's paws.", "it's", "De ello: its (sin apóstrofo). It's = it is.", "Belonging to it: its (no apostrophe). It's = it is.");
P("M", ["Is this book yours?", "Is this book your?", "Is this book you?"], "Sin nombre detrás: yours.", "With no noun after it: yours.");
O("M", "My parents' house is near the beach.", "Parents' (plural con -s: solo apóstrofo) + house.", "Parents' (a plural with -s: just the apostrophe) + house.");
R("M", "This is the bike of my brother. (Use 's.)", ["This is my brother's bike."], "La bici de mi hermano = my brother's bike.", "My brother's bike is more natural.");

C("H", "Between you and ___, I don't like him.", ["me", "I", "my"], "Después de between (preposición): me.", "After between (a preposition): me.");
C("H", "My friends and ___ went to the concert.", ["I", "me", "my"], "Es parte del sujeto (antes del verbo): I.", "It's part of the subject (before the verb): I.");
C("H", "Everybody did ___ homework.", ["their", "his", "its"], "Con everybody se usa their para no decir si es chico o chica.", "With everybody we use their so we don't say if it's a man or a woman.");
C("H", "A friend of ___ told me.", ["mine", "me", "my"], "A friend of mine = un amigo mío.", "A friend of mine = one of my friends.");
C("H", "The bird hurt ___ wing.", ["its", "it's", "his"], "De ello (el pájaro): its.", "Belonging to it (the bird): its.");
C("H", "My ___ school is near here.", ["children's", "childrens'", "childrens"], "Children ya es plural sin -s: se añade 's.", "Children is already plural without -s: add 's.");
C("H", "That's not your fault, it's ___.", ["mine", "my", "me"], "Sin nombre detrás: mine.", "With no noun after it: mine.");
C("H", "___ jacket is this?", ["Whose", "Who's", "Who"], "Whose = de quién. Who's = who is.", "Whose = of who. Who's = who is.");
C("H", "Laura and Tom invited ___ to their wedding.", ["us", "we", "our"], "Después del verbo: us.", "After the verb: us.");
T("H", "The students got ___ results. (they)", ["their"], "Posesivo de they: their.", "Possessive of they: their.");
T("H", "She hurt ___ hand. (she)", ["her"], "En inglés las partes del cuerpo llevan posesivo: her hand.", "In English body parts take a possessive: her hand.");
T("H", "Let ___ go! (we)", ["us"], "Let + objeto: let us (let's).", "Let + object: let us (let's).");
T("H", "Is this pen ___ or ___? (you / he, without nouns)", ["yours / his"], "Sin nombre detrás: yours, his.", "With no noun after them: yours, his.");
T("H", "It's not my problem, it's ___. (they, without a noun)", ["theirs"], "Sin nombre detrás: theirs.", "With no noun after it: theirs.");
E("H", "Me and my friend went to the party.", "Me", "Es sujeto: My friend and I went...", "It's the subject: My friend and I went...");
E("H", "Laura and his brother are here.", "his", "El hermano es de Laura (ella): her brother.", "The brother is Laura's (she): her brother.");
E("H", "Who's book is this?", "Who's", "De quién = whose. Who's = who is.", "Of who = whose. Who's = who is.");
P("H", ["The children's toys are everywhere.", "The childrens' toys are everywhere.", "The childrens toys are everywhere."], "Children + 's.", "Children + 's.");
P("H", ["She and I are friends.", "Her and me are friends.", "She and me are friends."], "Es el sujeto: she and I.", "It's the subject: she and I.");
O("H", "A friend of mine lives in Paris.", "A friend of mine = un amigo mío.", "A friend of mine = one of my friends.");
R("H", "These are the toys of the children. (Use 's.)", ["These are the children's toys."], "The children's toys.", "The children's toys.");

// ================= THIS / THAT =================
topic("this-that", "This, that, these, those", "Near or far, singular or plural: this book, these books, that car, those cars.",
  [
    "Cerca o lejos: **this / these** = cerca (esto, estos). **that / those** = lejos (eso, aquello). || **This** phone is new. || **That** house over there is old.",
    "Singular o plural: **this / that** + singular; **these / those** + plural. || **this** book → **these** books || **that** car → **those** cars || (~~this books~~)",
    "Solos o con nombre: pueden ir sin nombre detrás. || **This** is my sister. || Is **that** yours? || **These** are delicious.",
    "Al teléfono y al presentar: **This is** Ana (me presento o presento a alguien). **Is that** Tom? (preguntas quién es). || Hello, **this is** Pablo. || **Is that** you, Mum?",
    "Tiempo: **this** = ahora (this week, this morning); **that** = algo pasado (that day, those days). || I'm busy **this** week. || **That** day was amazing.",
  ],
  [
    "Near or far: **this / these** = near. **that / those** = far. || **This** phone is new. || **That** house over there is old.",
    "Singular or plural: **this / that** + singular; **these / those** + plural. || **this** book → **these** books || **that** car → **those** cars || (~~this books~~)",
    "Alone or with a noun: they can go with no noun after them. || **This** is my sister. || Is **that** yours? || **These** are delicious.",
    "On the phone and introducing people: **This is** Ana (I say who I am or who she is). **Is that** Tom? (you ask who it is). || Hello, **this is** Pablo. || **Is that** you, Mum?",
    "Time: **this** = now (this week, this morning); **that** = in the past (that day, those days). || I'm busy **this** week. || **That** day was amazing.",
  ]);
C("E", "___ book here is mine.", ["This", "These", "Those"], "Cerca (here) y singular: this.", "Near (here) and singular: this.");
C("E", "Look at ___ birds in the sky!", ["those", "this", "that"], "Lejos y plural: those.", "Far and plural: those.");
C("E", "___ shoes I'm wearing are new.", ["These", "This", "That"], "Cerca (las llevo puestas) y plural: these.", "Near (I'm wearing them) and plural: these.");
C("E", "Is ___ your car over there?", ["that", "those", "these"], "Lejos (over there) y singular: that.", "Far (over there) and singular: that.");
C("E", "___ is my friend, Laura.", ["This", "These", "Those"], "Presentar a una persona: this is.", "Introducing one person: this is.");
C("E", "Who are ___ people over there?", ["those", "that", "this"], "Lejos y plural (people): those.", "Far and plural (people): those.");
C("E", "___ apples here are very sweet.", ["These", "This", "Those"], "Cerca (here) y plural: these.", "Near (here) and plural: these.");
C("E", "Can you give me ___ cup here?", ["this", "these", "those"], "Cerca y singular: this.", "Near and singular: this.");
C("E", "Hello, ___ is Pablo. Can I speak to Ana?", ["this", "that", "these"], "Al teléfono, para decir quién eres: this is.", "On the phone, to say who you are: this is.");
T("E", "___ is my sister. (near, one person)", ["This"], "Cerca y singular: this.", "Near and singular: this.");
T("E", "___ are my keys. (near, plural)", ["These"], "Cerca y plural: these.", "Near and plural: these.");
T("E", "Is ___ your dog over there? (far, one)", ["that"], "Lejos y singular: that.", "Far and singular: that.");
T("E", "Do you like ___ shoes over there? (far, plural)", ["those"], "Lejos y plural: those.", "Far and plural: those.");
T("E", "___ week I'm very busy. (now)", ["This"], "Ahora: this week.", "Now: this week.");
E("E", "This books are interesting.", "This", "Books es plural: these books.", "Books is plural: these books.");
E("E", "I like those shirt.", "those", "Shirt es singular: that shirt.", "Shirt is singular: that shirt.");
P("E", ["These are my friends.", "This are my friends.", "These is my friends."], "Plural: these are.", "Plural: these are.");
P("E", ["That man over there is my teacher.", "Those man over there is my teacher.", "These man over there is my teacher."], "Lejos y singular: that man.", "Far and singular: that man.");
O("E", "Are these your glasses?", "Are + these + your glasses.", "Are + these + your glasses.");
R("E", "This is my pen. (Make it plural: pens.)", ["These are my pens."], "This is → these are.", "This is → these are.");

C("M", "Hello? Is ___ Tom?", ["that", "this", "those"], "Al teléfono, para preguntar quién es: Is that...?", "On the phone, to ask who it is: Is that...?");
C("M", "Mmm, ___ cakes are delicious!", ["these", "those", "this"], "Te las estás comiendo (cerca) y plural: these.", "You're eating them (near) and plural: these.");
C("M", "Do you remember ___ day at the beach last summer?", ["that", "this", "these"], "Pasado y singular: that day.", "Past and singular: that day.");
C("M", "I'm very busy ___ morning.", ["this", "that", "these"], "Hoy (ahora): this morning.", "Today (now): this morning.");
C("M", "___ was the best holiday of my life.", ["That", "These", "Those"], "Algo pasado y singular: that.", "In the past and singular: that.");
C("M", "Who is ___ girl next to the window over there?", ["that", "this", "these"], "Lejos y singular: that.", "Far and singular: that.");
C("M", "How much are ___ sunglasses in the window?", ["those", "that", "this"], "Sunglasses es plural y están lejos: those.", "Sunglasses is plural and they're far: those.");
C("M", "— I'll make dinner tonight. — ___'s a great idea!", ["That", "Those", "These"], "Para responder a lo que alguien acaba de decir: that.", "To answer what someone just said: that.");
C("M", "Are ___ your children over there?", ["those", "that", "this"], "Lejos y plural: those.", "Far and plural: those.");
T("M", "In ___ days, people didn't have phones. (long ago)", ["those"], "Pasado y plural: those days.", "Past and plural: those days.");
T("M", "___ are my parents, Tom and Ana. (introducing, here)", ["These"], "Presentar a dos personas: these are.", "Introducing two people: these are.");
T("M", "Is ___ seat free? (next to you)", ["this"], "Cerca y singular: this.", "Near and singular: this.");
T("M", "Look at ___ stars! (in the sky)", ["those"], "Lejos y plural: those.", "Far and plural: those.");
T("M", "___ is Laura speaking. (on the phone)", ["This"], "Al teléfono, para decir quién eres: this.", "On the phone, to say who you are: this.");
E("M", "Those car is very fast.", "Those", "Car es singular: that car.", "Car is singular: that car.");
E("M", "These is my brother.", "These", "Una persona: this is my brother.", "One person: this is my brother.");
E("M", "I don't like this shoes.", "this", "Shoes es plural: these shoes.", "Shoes is plural: these shoes.");
P("M", ["What's that noise?", "What's those noise?", "What's these noise?"], "Noise es singular: that.", "Noise is singular: that.");
O("M", "Who are those people over there?", "Who are + those people + over there.", "Who are + those people + over there.");
R("M", "That tree is very old. (Make it plural: trees.)", ["Those trees are very old."], "That tree is → those trees are.", "That tree is → those trees are.");

C("H", "I can't believe it! ___ is amazing news.", ["This", "These", "Those"], "News es incontable (singular): this.", "News is uncountable (singular): this.");
C("H", "___ trousers are too short for me.", ["These", "This", "That"], "Trousers es plural en inglés: these.", "Trousers is plural in English: these.");
C("H", "Was ___ you on the phone last night?", ["that", "those", "these"], "Pasado, una persona: was that you?", "Past, one person: was that you?");
C("H", "___ who want to come should call me.", ["Those", "That", "These"], "Those who = los que (personas).", "Those who = the people who.");
C("H", "___ police officers over there are very kind.", ["Those", "That", "This"], "Lejos y plural: those.", "Far and plural: those.");
C("H", "I'll never forget ___ night.", ["that", "those", "these"], "Algo pasado y singular: that night.", "In the past and singular: that night.");
C("H", "___ jeans look great on you!", ["Those", "That", "This"], "Jeans es plural: those.", "Jeans is plural: those.");
C("H", "My new phone is better than ___ one.", ["that", "those", "these"], "One es singular: that one.", "One is singular: that one.");
T("H", "___ information here is very useful. (this / these)", ["This"], "Information es incontable: this.", "Information is uncountable: this.");
T("H", "These glasses are mine and ___ over there are yours. (that / those)", ["those"], "Plural y lejos: those.", "Plural and far: those.");
T("H", "Can you put ___ scissors away? (this / these)", ["these"], "Scissors es plural: these.", "Scissors is plural: these.");
T("H", "Is ___ your money on the table? (that / those)", ["that"], "Money es incontable: that.", "Money is uncountable: that.");
T("H", "I don't understand ___ instructions. (this / these)", ["these"], "Instructions es plural: these.", "Instructions is plural: these.");
E("H", "This news are fantastic.", "are", "News es singular: this news is.", "News is singular: this news is.");
E("H", "That scissors are sharp.", "That", "Scissors es plural: those scissors.", "Scissors is plural: those scissors.");
E("H", "Who are that people?", "that", "People es plural: those people.", "People is plural: those people.");
P("H", ["These people are very friendly.", "This people are very friendly.", "These people is very friendly."], "People es plural: these people are.", "People is plural: these people are.");
P("H", ["I like this music.", "I like these music.", "I like those music."], "Music es incontable: this music.", "Music is uncountable: this music.");
O("H", "Is that your coat or mine?", "Is + that + your coat + or mine.", "Is + that + your coat + or mine.");
R("H", "This child is noisy. (Make it plural: children.)", ["These children are noisy."], "This child is → these children are.", "This child is → these children are.");

// ================= COUNTABLE / UNCOUNTABLE =================
topic("countable-uncountable", "Some, any, much, many, a lot of", "Countable and uncountable nouns: some and any, much and many, a few and a little.",
  [
    "Contables e incontables: los **contables** se pueden contar (an apple, two apples). Los **incontables** no llevan a ni plural: water, money, bread, information, advice, furniture, homework. || **an** apple, three **apples** || some **water** (~~a water~~, ~~waters~~) || some **advice** (~~an advice~~)",
    "Some: en **afirmativas**, con plural o incontable. También al **ofrecer** o **pedir** algo. || There are **some** eggs. || I need **some** help. || Would you like **some** tea?",
    "Any: en **negativas** y **preguntas**. || There isn't **any** milk. || Have you got **any** brothers? || I don't have **any** money.",
    "Much / many: **many** + contable en plural; **much** + incontable. Sobre todo en negativas y preguntas. || How **many** people? || How **much** money? || I don't have **much** time.",
    "A lot of: vale para **todo** (contable e incontable) y es lo normal en afirmativas. || She has **a lot of** friends. || We drink **a lot of** water. || (~~She has much friends.~~)",
    "A few / a little: **a few** + contable (unos pocos), **a little** + incontable (un poco). || **a few** days || **a little** sugar",
  ],
  [
    "Countable and uncountable: **countable** nouns can be counted (an apple, two apples). **Uncountable** nouns have no a and no plural: water, money, bread, information, advice, furniture, homework. || **an** apple, three **apples** || some **water** (~~a water~~, ~~waters~~) || some **advice** (~~an advice~~)",
    "Some: in **positive** sentences, with plurals or uncountables. Also when you **offer** or **ask for** something. || There are **some** eggs. || I need **some** help. || Would you like **some** tea?",
    "Any: in **negatives** and **questions**. || There isn't **any** milk. || Have you got **any** brothers? || I don't have **any** money.",
    "Much / many: **many** + plural countable; **much** + uncountable. Mostly in negatives and questions. || How **many** people? || How **much** money? || I don't have **much** time.",
    "A lot of: works with **everything** (countable and uncountable) and is the normal choice in positive sentences. || She has **a lot of** friends. || We drink **a lot of** water. || (~~She has much friends.~~)",
    "A few / a little: **a few** + countable, **a little** + uncountable. || **a few** days || **a little** sugar",
  ]);
C("E", "There are ___ apples on the table.", ["some", "any", "much"], "Afirmativa con plural: some.", "Positive with a plural: some.");
C("E", "Is there ___ milk in the fridge?", ["any", "many", "a"], "Pregunta con incontable: any.", "A question with an uncountable: any.");
C("E", "I don't have ___ money.", ["any", "some", "many"], "Negativa: any.", "Negative: any.");
C("E", "How ___ brothers have you got?", ["many", "much", "any"], "Brothers se cuenta: how many.", "You can count brothers: how many.");
C("E", "How ___ money do you need?", ["much", "many", "a"], "Money es incontable: how much.", "Money is uncountable: how much.");
C("E", "Can I have ___ water, please?", ["some", "any", "many"], "Al pedir algo: some.", "When you ask for something: some.");
C("E", "She has ___ apple in her bag.", ["an", "a", "some"], "Una manzana (contable, empieza por vocal): an.", "One apple (countable, starts with a vowel): an.");
C("E", "I need ___ information.", ["some", "an", "many"], "Information es incontable: some, nunca an.", "Information is uncountable: some, never an.");
T("E", "There isn't ___ bread. (some / any)", ["any"], "Negativa: any.", "Negative: any.");
T("E", "We've got ___ eggs. (some / any)", ["some"], "Afirmativa: some.", "Positive: some.");
T("E", "How ___ people were there? (much / many)", ["many"], "People se cuenta: many.", "You can count people: many.");
T("E", "How ___ sugar do you want? (much / many)", ["much"], "Sugar es incontable: much.", "Sugar is uncountable: much.");
T("E", "I've got ___ friends in London. (a lot of / much)", ["a lot of"], "Afirmativa con contable: a lot of.", "Positive with a countable: a lot of.");
E("E", "I need an advice.", "an", "Advice es incontable: some advice.", "Advice is uncountable: some advice.");
E("E", "There aren't some chairs.", "some", "Negativa: any. There aren't any chairs.", "Negative: any. There aren't any chairs.");
P("E", ["I don't have much time.", "I don't have many time.", "I don't have a time."], "Time (tiempo) es incontable: much.", "Time is uncountable here: much.");
P("E", ["Can I have some bread?", "Can I have a bread?", "Can I have breads?"], "Bread es incontable: some bread.", "Bread is uncountable: some bread.");
O("E", "Is there any coffee left?", "Pregunta: Is there + any.", "Question: Is there + any.");
M("E", ["How many", "How much", "There isn't"], ["chairs are there?", "milk is there?", "any cheese."], "Many + contable, much + incontable, isn't + any.", "Many + countable, much + uncountable, isn't + any.");
R("E", "There is some juice. (Make it negative.)", ["There isn't any juice.", "There is not any juice.", "There is no juice."], "Negativa: some pasa a any.", "Negative: some becomes any.");

C("M", "She gave me some good ___.", ["advice", "advices", "an advice"], "Advice es incontable: sin -s ni an.", "Advice is uncountable: no -s and no an.");
C("M", "There's ___ furniture in the room.", ["some", "a", "many"], "Furniture es incontable: some.", "Furniture is uncountable: some.");
C("M", "We don't have ___ homework today.", ["much", "many", "a"], "Homework es incontable: much.", "Homework is uncountable: much.");
C("M", "Would you like ___ coffee?", ["some", "any", "many"], "Al ofrecer: some.", "When you offer: some.");
C("M", "There were ___ people at the concert.", ["a lot of", "much", "a"], "Afirmativa con plural: a lot of.", "Positive with a plural: a lot of.");
C("M", "Can you lend me ___ money?", ["some", "many", "a"], "Al pedir algo: some.", "When you ask for something: some.");
C("M", "I only have ___ euros left.", ["a few", "a little", "much"], "Euros se cuentan: a few.", "You can count euros: a few.");
C("M", "Add ___ salt to the soup.", ["a little", "a few", "many"], "Salt es incontable: a little.", "Salt is uncountable: a little.");
C("M", "How ___ luggage do you have?", ["much", "many", "a"], "Luggage es incontable: how much.", "Luggage is uncountable: how much.");
T("M", "She doesn't eat ___ meat. (much / many)", ["much"], "Meat es incontable: much.", "Meat is uncountable: much.");
T("M", "There are only ___ biscuits left. (a few / a little)", ["a few"], "Biscuits se cuentan: a few.", "You can count biscuits: a few.");
T("M", "I speak ___ French. (a few / a little)", ["a little"], "Un idioma no se cuenta: a little.", "A language isn't countable: a little.");
T("M", "Have you got ___ questions? (some / any)", ["any"], "Pregunta: any.", "Question: any.");
T("M", "Do you want ___ tea? (some / any, offering)", ["some"], "Al ofrecer: some.", "When you offer: some.");
E("M", "The news are good.", "are", "News es incontable: the news is good.", "News is uncountable: the news is good.");
E("M", "How much people came?", "much", "People se cuenta: how many.", "You can count people: how many.");
P("M", ["I need some information.", "I need an information.", "I need some informations."], "Information es incontable.", "Information is uncountable.");
P("M", ["We didn't buy much food.", "We didn't buy many food.", "We didn't buy a food."], "Food es incontable: much.", "Food is uncountable: much.");
O("M", "How much money have you got?", "How much + money (incontable).", "How much + money (uncountable).");
R("M", "I have a lot of friends. (Make it negative with many.)", ["I don't have many friends.", "I do not have many friends."], "Negativa con contable: don't have many.", "Negative with a countable: don't have many.");

C("H", "Can you give me ___ about my CV?", ["some advice", "an advice", "some advices"], "Advice es incontable: some advice.", "Advice is uncountable: some advice.");
C("H", "There's too ___ traffic in this city.", ["much", "many", "a lot"], "Traffic es incontable: too much.", "Traffic is uncountable: too much.");
C("H", "There are too ___ cars in the centre.", ["many", "much", "a lot"], "Cars se cuentan: too many.", "You can count cars: too many.");
C("H", "We need ___ new furniture for the flat.", ["some", "a", "many"], "Furniture es incontable: some.", "Furniture is uncountable: some.");
C("H", "Hardly ___ people came.", ["any", "some", "much"], "Hardly ya es casi negativo: va any.", "Hardly is almost negative: it takes any.");
C("H", "I've got ___ time, so let's have a coffee.", ["a little", "a few", "little"], "A little = un poco (suficiente). Little solo = casi nada.", "A little = some (enough). Little alone = almost none.");
C("H", "She's got ___ luggage: five suitcases!", ["a lot of", "many", "a few"], "Luggage es incontable y es mucho: a lot of.", "Luggage is uncountable and there's a lot: a lot of.");
C("H", "There isn't ___ room in the car.", ["much", "many", "a"], "Room (espacio) es incontable: much.", "Room (space) is uncountable: much.");
C("H", "I'd like ___ piece of cake.", ["a", "some", "any"], "Piece se cuenta: a piece of cake.", "You can count pieces: a piece of cake.");
T("H", "We had ___ fun at the party. (much / a lot of)", ["a lot of"], "Afirmativa: a lot of (much suena raro en afirmativa).", "Positive: a lot of (much sounds odd in positive sentences).");
T("H", "There ___ (be) some money on the table.", ["is"], "Money es incontable: there is.", "Money is uncountable: there is.");
T("H", "The equipment ___ (be) very expensive.", ["is"], "Equipment es incontable: is.", "Equipment is uncountable: is.");
T("H", "How ___ pieces of cake did you eat? (much / many)", ["many"], "Pieces se cuentan: many.", "You can count pieces: many.");
T("H", "There ___ (not / be) much traffic today.", ["isn't", "is not"], "Traffic es incontable: there isn't.", "Traffic is uncountable: there isn't.");
E("H", "We need more informations.", "informations", "Information no tiene plural.", "Information has no plural.");
E("H", "My hair are very long.", "are", "Hair (el pelo) es incontable: my hair is.", "Hair is uncountable: my hair is.");
E("H", "She has much friends in Madrid.", "much", "Friends se cuentan: many friends o a lot of friends.", "You can count friends: many friends or a lot of friends.");
P("H", ["There isn't much traffic today.", "There aren't many traffic today.", "There isn't many traffic today."], "Traffic es incontable: isn't much.", "Traffic is uncountable: isn't much.");
P("H", ["Could I have some more bread?", "Could I have many more bread?", "Could I have a more bread?"], "Pedir algo: some more + incontable.", "Asking for something: some more + uncountable.");
O("H", "There isn't much milk left.", "There isn't + much + milk.", "There isn't + much + milk.");
R("H", "There are a few eggs. (Make it a question with any.)", ["Are there any eggs?"], "Pregunta: Are there any + plural?", "Question: Are there any + plural?");

save(process.argv[2]);
