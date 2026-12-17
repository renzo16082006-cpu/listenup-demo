// Tanda 4: have got, imperativos, verbo + -ing o + to. Uso: node batch4.js <topics.json>
const { topic, C, T, E, P, O, M, R, save } = require("./lib");

// ================= HAVE GOT =================
topic("have-got", "Have got and have", "I've got, she hasn't got, have you got...? and do you have...?",
  [
    "Have got = tener (muy usado en inglés británico). **I / you / we / they have got**; **he / she / it has got**. Contracciones: I've got, she's got. || I**'ve got** two brothers. || She**'s got** blue eyes.",
    "Negativa: **haven't got / hasn't got**, sin do. || We **haven't got** a car. || He **hasn't got** any money.",
    "Preguntas: **Have / Has** + sujeto + **got**. Respuesta corta: Yes, I have / No, she hasn't. || **Have** you **got** a pen? || **Has** she **got** a dog? — Yes, she **has**.",
    "Have sin got usa do: **do you have / does she have / don't have**. Significan lo mismo, pero no se mezclan. || **Do** you **have** a pen? = **Have** you **got** a pen? || (~~Do you have got a pen?~~)",
    "Got solo para tener: have got es para **cosas, familia, aspecto y enfermedades**. Para acciones (comer, ducharse, pasarlo bien) solo **have**. || I**'ve got** a cold. || I **have** breakfast at 8. (~~I've got breakfast at 8.~~)",
    "En pasado: **had / didn't have / did you have** (had got casi no se usa). || I **had** a bike when I was a kid. || **Did** you **have** a pet?",
  ],
  [
    "Have got = have (very common in British English). **I / you / we / they have got**; **he / she / it has got**. Short forms: I've got, she's got. || I**'ve got** two brothers. || She**'s got** blue eyes.",
    "Negative: **haven't got / hasn't got**, no do. || We **haven't got** a car. || He **hasn't got** any money.",
    "Questions: **Have / Has** + subject + **got**. Short answer: Yes, I have / No, she hasn't. || **Have** you **got** a pen? || **Has** she **got** a dog? — Yes, she **has**.",
    "Have without got uses do: **do you have / does she have / don't have**. They mean the same, but you don't mix them. || **Do** you **have** a pen? = **Have** you **got** a pen? || (~~Do you have got a pen?~~)",
    "Got only for owning: have got is for **things, family, looks and illnesses**. For actions (eating, having a shower, having fun) only **have**. || I**'ve got** a cold. || I **have** breakfast at 8. (~~I've got breakfast at 8.~~)",
    "In the past: **had / didn't have / did you have** (had got is hardly used). || I **had** a bike when I was a kid. || **Did** you **have** a pet?",
  ]);
C("E", "I ___ got two sisters.", ["have", "has", "am"], "Con I: have got.", "With I: have got.");
C("E", "She ___ got long hair.", ["has", "have", "is"], "Con she: has got.", "With she: has got.");
C("E", "We ___ got a car.", ["haven't", "hasn't", "don't"], "Con we: haven't got (sin do).", "With we: haven't got (no do).");
C("E", "___ you got a pen?", ["Have", "Do", "Has"], "Pregunta con got: Have you got...?", "A question with got: Have you got...?");
C("E", "___ your brother got a girlfriend?", ["Has", "Have", "Does"], "Your brother = he: Has... got?", "Your brother = he: Has... got?");
C("E", "They've ___ a big garden.", ["got", "get", "gotten"], "Have got: they've got.", "Have got: they've got.");
C("E", "— Have you got a dog? — Yes, I ___.", ["have", "do", "got"], "Respuesta corta a Have you got...?: Yes, I have.", "Short answer to Have you got...?: Yes, I have.");
C("E", "He ___ got any money.", ["hasn't", "haven't", "doesn't"], "Con he: hasn't got.", "With he: hasn't got.");
T("E", "I ___ (have got) a new phone.", ["have got", "'ve got"], "Con I: have got (I've got).", "With I: have got (I've got).");
T("E", "My cat ___ (have got) green eyes.", ["has got"], "My cat = it: has got.", "My cat = it: has got.");
T("E", "___ you ___ (have got) a car?", ["Have / got"], "Have + you + got.", "Have + you + got.");
T("E", "She ___ (not / have got) a bike.", ["hasn't got", "has not got"], "Con she: hasn't got.", "With she: hasn't got.");
T("E", "— Has he got a job? — No, he ___.", ["hasn't", "has not"], "Respuesta corta: No, he hasn't.", "Short answer: No, he hasn't.");
E("E", "She have got two cats.", "have", "Con she: has got.", "With she: has got.");
E("E", "He haven't got a car.", "haven't", "Con he: hasn't got.", "With he: hasn't got.");
P("E", ["Have you got a brother?", "Do you got a brother?", "Have you a got brother?"], "Have + sujeto + got.", "Have + subject + got.");
P("E", ["She's got a cold.", "She has a got cold.", "She's get a cold."], "She's got = she has got.", "She's got = she has got.");
O("E", "Have you got any brothers?", "Have + you + got + any.", "Have + you + got + any.");
M("E", ["I've got", "She hasn't", "Have you"], ["two cats.", "got a dog.", "got a pet?"], "I've got + cosa; hasn't + got; Have you + got...?", "I've got + thing; hasn't + got; Have you + got...?");
R("E", "I've got a bike. (Make it negative.)", ["I haven't got a bike.", "I have not got a bike."], "Negativa: haven't got.", "Negative: haven't got.");

C("M", "___ she got any brothers or sisters?", ["Has", "Have", "Does"], "Con she: Has she got...?", "With she: Has she got...?");
C("M", "Do you ___ a car?", ["have", "have got", "has"], "Con do va have, sin got.", "With do use have, without got.");
C("M", "My dad ___ have a beard.", ["doesn't", "hasn't", "isn't"], "Have sin got: doesn't have.", "Have without got: doesn't have.");
C("M", "I ___ a shower every morning.", ["have", "have got", "has got"], "Ducharse es una acción: solo have.", "Having a shower is an action: only have.");
C("M", "We ___ got time to stop for lunch.", ["haven't", "don't", "aren't"], "Con got: haven't got.", "With got: haven't got.");
C("M", "— Does she have a car? — No, she ___.", ["doesn't", "hasn't", "isn't"], "La pregunta usa does: No, she doesn't.", "The question uses does: No, she doesn't.");
C("M", "I've ___ a headache.", ["got", "get", "have"], "Enfermedades con have got: I've got a headache.", "Illnesses with have got: I've got a headache.");
C("M", "They ___ a party last Saturday.", ["had", "had got", "have got"], "Pasado: had.", "Past: had.");
C("M", "How many children ___ they got?", ["have", "has", "do"], "Con they: have... got.", "With they: have... got.");
T("M", "___ your sister ___ (have) a boyfriend? (with does)", ["Does / have"], "Does + have (sin got).", "Does + have (no got).");
T("M", "We ___ (not / have got) any milk.", ["haven't got", "have not got"], "Con we: haven't got.", "With we: haven't got.");
T("M", "Has he got a car? = ___ he ___ a car? (do / have)", ["Does / have"], "Con do: Does he have...?", "With do: Does he have...?");
T("M", "I ___ (have) lunch at two every day.", ["have"], "Comer es una acción: have (sin got).", "Eating is an action: have (no got).");
T("M", "She ___ (have got) a terrible cold.", ["has got", "'s got"], "Con she: has got.", "With she: has got.");
E("M", "I've got breakfast at eight.", "got", "Desayunar es una acción: I have breakfast.", "Breakfast is an action: I have breakfast.");
E("M", "Does he has a laptop?", "has", "Después de does: have.", "After does: have.");
E("M", "They hasn't got a garden.", "hasn't", "Con they: haven't got.", "With they: haven't got.");
P("M", ["Do you have any pets?", "Do you have got any pets?", "Have you any got pets?"], "Do + have, sin got.", "Do + have, no got.");
O("M", "How many cousins has she got?", "How many + has + she + got.", "How many + has + she + got.");
R("M", "Has she got a car? (Use does.)", ["Does she have a car?"], "Does she have...?", "Does she have...?");

C("H", "I ___ a bike when I was a child.", ["had", "had got", "have got"], "Pasado: had.", "Past: had.");
C("H", "___ you have a good weekend?", ["Did", "Had", "Have"], "Pregunta en pasado: Did you have...?", "Past question: Did you have...?");
C("H", "Sorry, I can't talk now. I ___ dinner.", ["am having", "have got", "has"], "Acción ahora: I'm having dinner (nunca have got).", "An action now: I'm having dinner (never have got).");
C("H", "She ___ a lot of homework this week.", ["has got", "have got", "is got"], "Con she: has got.", "With she: has got.");
C("H", "My grandparents ___ a farm, but they sold it.", ["had", "had got", "have got"], "Pasado: had.", "Past: had.");
C("H", "___ anyone got a charger?", ["Has", "Have", "Does"], "Anyone va como singular: Has anyone got...?", "Anyone works like singular: Has anyone got...?");
C("H", "I haven't got ___ money.", ["any", "some", "no"], "Negativa: any. No ya es negativo: haven't got no está mal.", "Negative: any. No is already negative: haven't got no is wrong.");
C("H", "Don't worry, we ___ plenty of time.", ["have got", "has got", "are got"], "Con we: have got.", "With we: have got.");
T("H", "___ you ___ (have) a pet when you were young?", ["Did / have"], "Pasado: Did + have.", "Past: Did + have.");
T("H", "We ___ (not / have) a car when I was a kid.", ["didn't have", "did not have"], "Pasado negativo: didn't have.", "Past negative: didn't have.");
T("H", "They ___ (have) a great time at the party yesterday.", ["had"], "Pasarlo bien en pasado: had a great time.", "Having fun in the past: had a great time.");
T("H", "My phone ___ (not / have got) much battery left.", ["hasn't got", "has not got"], "My phone = it: hasn't got.", "My phone = it: hasn't got.");
T("H", "— Have your parents got a dog? — Yes, they ___.", ["have"], "Respuesta corta: Yes, they have.", "Short answer: Yes, they have.");
E("H", "Did you had a good holiday?", "had", "Después de did: have.", "After did: have.");
E("H", "I haven't got no money.", "no", "Haven't ya es negativo: any money.", "Haven't is already negative: any money.");
E("H", "She hasn't got a car and she doesn't has a bike.", "has", "Después de doesn't: have.", "After doesn't: have.");
P("H", ["I didn't have time to call you.", "I wasn't have time to call you.", "I didn't had time to call you."], "Pasado negativo: didn't have.", "Past negative: didn't have.");
P("H", ["We had a great time.", "We had got a great time.", "We have got a great time yesterday."], "Pasarlo bien: have a great time, en pasado had.", "Having fun: have a great time, in the past had.");
O("H", "Did you have a nice weekend?", "Did + you + have.", "Did + you + have.");
R("H", "They've got a lot of friends. (Make it a question with do.)", ["Do they have a lot of friends?"], "Do + they + have.", "Do + they + have.");

// ================= IMPERATIVES =================
topic("imperatives", "Open the door, don't worry, let's go", "Orders and instructions: the base verb, don't, be careful and let's.",
  [
    "Órdenes e instrucciones: el **verbo base**, sin sujeto. Igual para tú y vosotros. || **Open** the window. || **Sit** down, please. || **Turn** left at the bank.",
    "Negativa: **Don't** + verbo. || **Don't** touch that! || **Don't** worry. || (~~Not touch that!~~)",
    "Con be: **Be** + adjetivo; negativa **Don't be**. || **Be** careful! || **Don't be** late. || (~~Not be late.~~)",
    "Let's: para proponer algo **juntos**: **Let's** + verbo; negativa **Let's not** + verbo. || **Let's** go to the beach! || **Let's not** argue. || (~~Let's to go~~)",
    "Más amable: con **please** o con una pregunta: **Could you**...? || **Please** close the door. || **Could you** close the door, please?",
    "Always / never al principio: **Always** + verbo, **Never** + verbo. || **Always** wear a helmet. || **Never** give your password to anyone.",
  ],
  [
    "Orders and instructions: the **base verb**, with no subject. The same for one person or many. || **Open** the window. || **Sit** down, please. || **Turn** left at the bank.",
    "Negative: **Don't** + verb. || **Don't** touch that! || **Don't** worry. || (~~Not touch that!~~)",
    "With be: **Be** + adjective; negative **Don't be**. || **Be** careful! || **Don't be** late. || (~~Not be late.~~)",
    "Let's: to suggest doing something **together**: **Let's** + verb; negative **Let's not** + verb. || **Let's** go to the beach! || **Let's not** argue. || (~~Let's to go~~)",
    "More polite: with **please** or a question: **Could you**...? || **Please** close the door. || **Could you** close the door, please?",
    "Always / never at the start: **Always** + verb, **Never** + verb. || **Always** wear a helmet. || **Never** give your password to anyone.",
  ]);
C("E", "___ the door, please.", ["Close", "Closes", "Closing"], "Orden: verbo base.", "Order: base verb.");
C("E", "___ touch that! It's hot!", ["Don't", "Not", "No"], "Negativa: Don't + verbo.", "Negative: Don't + verb.");
C("E", "___ careful!", ["Be", "Are", "Is"], "Con adjetivo: Be careful.", "With an adjective: Be careful.");
C("E", "___ go to the cinema tonight!", ["Let's", "Let", "Let us to"], "Proponer algo juntos: Let's + verbo.", "Suggesting something together: Let's + verb.");
C("E", "Please ___ down.", ["sit", "sits", "sitting"], "Verbo base: sit.", "Base verb: sit.");
C("E", "___ worry, it's OK.", ["Don't", "Not", "Doesn't"], "Don't worry.", "Don't worry.");
C("E", "___ quiet, please.", ["Be", "Are", "Being"], "Con adjetivo: Be quiet.", "With an adjective: Be quiet.");
C("E", "Turn ___ at the traffic lights.", ["left", "to left", "the left"], "Turn left / turn right.", "Turn left / turn right.");
T("E", "___ (not / be) late!", ["Don't be", "Do not be"], "Don't be + adjetivo.", "Don't be + adjective.");
T("E", "___ (open) your books on page 10.", ["Open"], "Verbo base.", "Base verb.");
T("E", "___ (not / eat) in class.", ["Don't eat", "Do not eat"], "Don't + verbo.", "Don't + verb.");
T("E", "___ (let's / have) a pizza!", ["Let's have"], "Let's + verbo base.", "Let's + base verb.");
T("E", "___ (listen) to me!", ["Listen"], "Verbo base.", "Base verb.");
E("E", "Not run in the corridor.", "Not", "Negativa: Don't run.", "Negative: Don't run.");
E("E", "Doesn't shout, please.", "Doesn't", "En órdenes siempre don't: Don't shout.", "In orders always don't: Don't shout.");
P("E", ["Don't be sad.", "Don't sad.", "Not be sad."], "Don't be + adjetivo.", "Don't be + adjective.");
P("E", ["Let's go home.", "Let's to go home.", "Let's going home."], "Let's + verbo base.", "Let's + base verb.");
O("E", "Don't forget your keys.", "Don't + verbo.", "Don't + verb.");
R("E", "You must close the door. (Make it an order.)", ["Close the door."], "Verbo base sin sujeto.", "Base verb with no subject.");
R("E", "You shouldn't shout. (Make it an order with don't.)", ["Don't shout.", "Do not shout."], "Don't + verbo.", "Don't + verb.");

C("M", "___ be so rude!", ["Don't", "Not", "Doesn't"], "Don't be + adjetivo.", "Don't be + adjective.");
C("M", "Let's ___ a taxi.", ["take", "to take", "taking"], "Let's + verbo base.", "Let's + base verb.");
C("M", "___ give your password to anyone.", ["Never", "Not", "Don't never"], "Never + verbo. Nunca don't never.", "Never + verb. Never don't never.");
C("M", "___ wear a helmet when you ride a bike.", ["Always", "Never", "Don't always"], "Consejo de seguridad: Always wear...", "A safety tip: Always wear...");
C("M", "Let's ___ tell anyone.", ["not", "don't", "no"], "Negativa de let's: let's not.", "Negative of let's: let's not.");
C("M", "___ you pass me the salt, please?", ["Could", "Do", "Are"], "Petición amable: Could you...?", "A polite request: Could you...?");
C("M", "Go straight on and ___ the second street on the right.", ["take", "takes", "to take"], "Instrucciones: verbo base.", "Directions: base verb.");
C("M", "___ in the queue, please.", ["Wait", "Waiting", "You wait to"], "Verbo base.", "Base verb.");
C("M", "Please ___ your phones off.", ["turn", "turns", "turning"], "Please + verbo base.", "Please + base verb.");
T("M", "___ (not / be) afraid. The dog is friendly.", ["Don't be", "Do not be"], "Don't be + adjetivo.", "Don't be + adjective.");
T("M", "___ (let's / not / wait) any longer.", ["Let's not wait"], "Let's not + verbo.", "Let's not + verb.");
T("M", "___ (always / check) your answers.", ["Always check"], "Always + verbo.", "Always + verb.");
T("M", "___ (never / leave) your bag alone at the airport.", ["Never leave"], "Never + verbo.", "Never + verb.");
T("M", "Please ___ (not / park) here.", ["don't park", "do not park"], "Please don't + verbo.", "Please don't + verb.");
E("M", "Let's to go for a walk.", "to", "Let's + verbo base, sin to.", "Let's + base verb, no to.");
E("M", "Don't to forget my birthday!", "to", "Don't + verbo base, sin to.", "Don't + base verb, no to.");
P("M", ["Never open the door to strangers.", "Don't never open the door to strangers.", "Not open never the door to strangers."], "Never + verbo.", "Never + verb.");
P("M", ["Be quiet, please.", "Are quiet, please.", "Being quiet, please."], "Be + adjetivo.", "Be + adjective.");
O("M", "Let's not watch TV tonight.", "Let's not + verbo.", "Let's not + verb.");
R("M", "We could go to the park. (Use Let's.)", ["Let's go to the park."], "Let's + verbo base.", "Let's + base verb.");

C("H", "___ you dare touch my phone!", ["Don't", "Not", "Never you"], "Expresión fija: Don't you dare... (ni se te ocurra).", "Fixed phrase: Don't you dare...");
C("H", "Please ___ me know if you need anything.", ["let", "to let", "letting"], "Please + verbo base: let me know.", "Please + base verb: let me know.");
C("H", "Let's ___, shall we?", ["go", "going", "to go"], "Let's + verbo base; shall we? al final.", "Let's + base verb; shall we? at the end.");
C("H", "___ make so much noise, the baby's sleeping.", ["Don't", "Not", "No"], "Don't + verbo.", "Don't + verb.");
C("H", "___ yourself at home!", ["Make", "Do", "Be"], "Expresión fija: Make yourself at home (estás en tu casa).", "Fixed phrase: Make yourself at home.");
C("H", "___ me a favour and close the window.", ["Do", "Make", "Be"], "Do someone a favour (hacer un favor).", "Do someone a favour.");
C("H", "___ stop now. We're nearly there!", ["Don't", "Let's", "Not"], "Ánimo: no pares ahora, don't stop.", "Encouragement: don't stop now.");
C("H", "___ forget to call your mum.", ["Don't", "Not", "No"], "Don't forget to...", "Don't forget to...");
T("H", "___ (not / let) the dog in the kitchen.", ["Don't let", "Do not let"], "Don't + let.", "Don't + let.");
T("H", "___ (let's / meet) at eight, shall we?", ["Let's meet"], "Let's + meet.", "Let's + meet.");
T("H", "Please ___ (not / be) angry with me.", ["don't be", "do not be"], "Please don't be + adjetivo.", "Please don't be + adjective.");
T("H", "___ (be) nice to your sister!", ["Be"], "Be + adjetivo.", "Be + adjective.");
T("H", "___ (let's / not / talk) about it now.", ["Let's not talk"], "Let's not + verbo.", "Let's not + verb.");
E("H", "Don't be worry about it.", "be", "Worry es un verbo: Don't worry.", "Worry is a verb: Don't worry.");
E("H", "Please not tell anyone.", "not", "Please don't tell anyone.", "Please don't tell anyone.");
E("H", "Let's don't argue.", "don't", "Negativa de let's: Let's not argue.", "Negative of let's: Let's not argue.");
P("H", ["Don't be late tomorrow.", "Be not late tomorrow.", "Don't late tomorrow."], "Don't be + adjetivo.", "Don't be + adjective.");
P("H", ["Let's not go out tonight.", "Let's don't go out tonight.", "Not let's go out tonight."], "Let's not + verbo.", "Let's not + verb.");
O("H", "Please don't leave your bags here.", "Please + don't + verbo.", "Please + don't + verb.");
R("H", "You shouldn't be nervous. (Make it an order.)", ["Don't be nervous.", "Do not be nervous."], "Don't be + adjetivo.", "Don't be + adjective.");

// ================= VERB + -ING OR TO =================
topic("verb-ing-to", "Verb + -ing or verb + to", "I enjoy reading, I want to go, good at drawing, stop smoking or stop to buy.",
  [
    "Verbo + -ing: después de **enjoy, like, love, hate, don't mind, finish, stop, avoid, keep, suggest, can't stand**. || I **enjoy reading**. || She **finished cooking**. || **Stop talking**!",
    "Verbo + to: después de **want, need, decide, hope, plan, learn, agree, promise, would like, forget**. || I **want to go** home. || We **decided to stay**. || I**'d like to** help.",
    "Después de preposición, siempre -ing: **interested in**, **good at**, **thanks for**, **before / after**, **without**, **look forward to**. || She's **good at drawing**. || **Thanks for coming**. || I'm **looking forward to seeing** you.",
    "-ing como sujeto: al principio de la frase va **-ing**. || **Swimming** is good for you. || **Learning** English takes time.",
    "To para el motivo: **to** + verbo = para. || I went to the shop **to buy** milk. (~~for buy~~) || She's saving money **to travel**.",
    "Cambian el significado: **stop** + -ing (dejar de) / **stop** + to (parar para); **remember / forget** + -ing (algo pasado) / + to (algo que hay que hacer). || I **stopped smoking**. || I **stopped to buy** water. || **Remember to call** your mum.",
  ],
  [
    "Verb + -ing: after **enjoy, like, love, hate, don't mind, finish, stop, avoid, keep, suggest, can't stand**. || I **enjoy reading**. || She **finished cooking**. || **Stop talking**!",
    "Verb + to: after **want, need, decide, hope, plan, learn, agree, promise, would like, forget**. || I **want to go** home. || We **decided to stay**. || I**'d like to** help.",
    "After a preposition, always -ing: **interested in**, **good at**, **thanks for**, **before / after**, **without**, **look forward to**. || She's **good at drawing**. || **Thanks for coming**. || I'm **looking forward to seeing** you.",
    "-ing as the subject: at the start of the sentence use **-ing**. || **Swimming** is good for you. || **Learning** English takes time.",
    "To for the reason: **to** + verb = in order to. || I went to the shop **to buy** milk. (~~for buy~~) || She's saving money **to travel**.",
    "They change the meaning: **stop** + -ing (no longer do it) / **stop** + to (stop in order to); **remember / forget** + -ing (something in the past) / + to (something you must do). || I **stopped smoking**. || I **stopped to buy** water. || **Remember to call** your mum.",
  ]);
C("E", "I enjoy ___ in the sea.", ["swimming", "to swim", "swim"], "Enjoy + -ing.", "Enjoy + -ing.");
C("E", "I want ___ a new phone.", ["to buy", "buying", "buy"], "Want + to.", "Want + to.");
C("E", "She hates ___ up early.", ["getting", "to getting", "get"], "Hate + -ing.", "Hate + -ing.");
C("E", "We need ___ now.", ["to go", "going", "go"], "Need + to.", "Need + to.");
C("E", "He decided ___ a doctor.", ["to become", "becoming", "become"], "Decide + to.", "Decide + to.");
C("E", "I'd like ___ a coffee, please.", ["to have", "having", "have"], "Would like + to.", "Would like + to.");
C("E", "She's good at ___.", ["drawing", "to draw", "draw"], "Después de preposición (at): -ing.", "After a preposition (at): -ing.");
C("E", "Thanks for ___ me.", ["helping", "to help", "help"], "Después de for: -ing.", "After for: -ing.");
C("E", "Stop ___! I'm trying to sleep.", ["talking", "to talk", "talk"], "Stop + -ing = dejar de hacer algo.", "Stop + -ing = no longer do it.");
T("E", "I hope ___ (see) you soon.", ["to see"], "Hope + to.", "Hope + to.");
T("E", "He doesn't mind ___ (wait).", ["waiting"], "Don't mind + -ing.", "Don't mind + -ing.");
T("E", "We're planning ___ (visit) Rome.", ["to visit"], "Plan + to.", "Plan + to.");
T("E", "I finished ___ (study) at ten.", ["studying"], "Finish + -ing.", "Finish + -ing.");
T("E", "They want ___ (learn) English.", ["to learn"], "Want + to.", "Want + to.");
E("E", "I enjoy to cook.", "to", "Enjoy + -ing: I enjoy cooking.", "Enjoy + -ing: I enjoy cooking.");
E("E", "She wants going home.", "going", "Want + to: She wants to go home.", "Want + to: She wants to go home.");
P("E", ["I'm interested in learning Chinese.", "I'm interested in learn Chinese.", "I'm interested in to learn Chinese."], "Después de in: -ing.", "After in: -ing.");
P("E", ["We decided to stay at home.", "We decided staying at home.", "We decided stay at home."], "Decide + to.", "Decide + to.");
O("E", "I want to learn to drive.", "Want + to + learn + to + drive.", "Want + to + learn + to + drive.");
R("E", "Swim is good for you. (Correct the sentence.)", ["Swimming is good for you."], "Como sujeto: -ing.", "As the subject: -ing.");

C("M", "___ is good for your health.", ["Running", "Run", "To running"], "Como sujeto: -ing.", "As the subject: -ing.");
C("M", "I went to the bank ___ some money.", ["to get", "for get", "for getting"], "Para (motivo): to + verbo.", "Reason: to + verb.");
C("M", "I'm looking forward to ___ you.", ["seeing", "see", "to see"], "Look forward to + -ing (to aquí es preposición).", "Look forward to + -ing (to is a preposition here).");
C("M", "Try to avoid ___ so much sugar.", ["eating", "to eat", "eat"], "Avoid + -ing.", "Avoid + -ing.");
C("M", "She promised ___ me.", ["to call", "calling", "call"], "Promise + to.", "Promise + to.");
C("M", "He left without ___ goodbye.", ["saying", "to say", "say"], "Después de without: -ing.", "After without: -ing.");
C("M", "They agreed ___ the house.", ["to sell", "selling", "sell"], "Agree + to.", "Agree + to.");
C("M", "I can't stand ___ in queues.", ["waiting", "to waiting", "wait"], "Can't stand + -ing.", "Can't stand + -ing.");
C("M", "Before ___ to bed, I read.", ["going", "to go", "go"], "Después de before: -ing.", "After before: -ing.");
C("M", "Would you mind ___ the window?", ["opening", "to open", "open"], "Would you mind + -ing.", "Would you mind + -ing.");
T("M", "She keeps ___ (ask) me the same question.", ["asking"], "Keep + -ing.", "Keep + -ing.");
T("M", "I'm learning ___ (play) the guitar.", ["to play"], "Learn + to.", "Learn + to.");
T("M", "He suggested ___ (go) to the beach.", ["going"], "Suggest + -ing.", "Suggest + -ing.");
T("M", "We're saving money ___ (buy) a car.", ["to buy"], "Motivo: to + verbo.", "Reason: to + verb.");
T("M", "After ___ (eat), we went for a walk.", ["eating"], "Después de after: -ing.", "After after: -ing.");
E("M", "I'm interested in study medicine.", "study", "Después de in: studying.", "After in: studying.");
E("M", "She went to Paris for learn French.", "for", "Motivo: to learn.", "Reason: to learn.");
P("M", ["I look forward to hearing from you.", "I look forward to hear from you.", "I look forward hearing from you."], "Look forward to + -ing.", "Look forward to + -ing.");
O("M", "Thanks for inviting me to your party.", "Thanks for + -ing.", "Thanks for + -ing.");
R("M", "I want to go to the cinema. (Use would like.)", ["I would like to go to the cinema.", "I'd like to go to the cinema."], "Would like + to.", "Would like + to.");

C("H", "I stopped ___ water because I was thirsty.", ["to buy", "buying", "buy"], "Stop + to = parar para hacer algo.", "Stop + to = stop in order to do something.");
C("H", "He stopped ___ two years ago. Now he's healthier.", ["smoking", "to smoke", "smoke"], "Stop + -ing = dejar de.", "Stop + -ing = no longer do it.");
C("H", "Remember ___ the lights before you go.", ["to turn off", "turning off", "turn off"], "Remember + to = algo que hay que hacer.", "Remember + to = something you must do.");
C("H", "I remember ___ him at a party years ago.", ["meeting", "to meet", "meet"], "Remember + -ing = recordar algo pasado.", "Remember + -ing = remember something in the past.");
C("H", "Don't forget ___ your passport!", ["to bring", "bringing", "bring"], "Forget + to = algo que hay que hacer.", "Forget + to = something you must do.");
C("H", "I'll never forget ___ the Eiffel Tower for the first time.", ["seeing", "to see", "see"], "Forget + -ing = un recuerdo.", "Forget + -ing = a memory.");
C("H", "It's no use ___ about it.", ["worrying", "to worry", "worry"], "It's no use + -ing.", "It's no use + -ing.");
C("H", "I'd rather ___ at home tonight.", ["stay", "to stay", "staying"], "Would rather + verbo base (sin to).", "Would rather + base verb (no to).");
T("H", "She made me ___ (laugh).", ["laugh"], "Make + persona + verbo base.", "Make + person + base verb.");
T("H", "I'm not used to ___ (drive) on the left.", ["driving"], "Be used to + -ing (estar acostumbrado).", "Be used to + -ing.");
T("H", "Did you remember ___ (lock) the door?", ["to lock"], "Algo que había que hacer: remember to.", "Something you had to do: remember to.");
T("H", "It's worth ___ (visit) the old town.", ["visiting"], "It's worth + -ing.", "It's worth + -ing.");
T("H", "He pretended ___ (be) asleep.", ["to be"], "Pretend + to.", "Pretend + to.");
E("H", "I'm looking forward to see you.", "see", "Look forward to + -ing: seeing.", "Look forward to + -ing: seeing.");
E("H", "My parents let me to go to the party.", "to", "Let + persona + verbo base: let me go.", "Let + person + base verb: let me go.");
E("H", "Would you mind to help me?", "to", "Would you mind + -ing: helping.", "Would you mind + -ing: helping.");
P("H", ["I'm used to working late.", "I'm used to work late.", "I used to working late."], "Be used to + -ing.", "Be used to + -ing.");
P("H", ["She let me use her car.", "She let me to use her car.", "She let me using her car."], "Let + persona + verbo base.", "Let + person + base verb.");
O("H", "It's worth seeing the film.", "It's worth + -ing.", "It's worth + -ing.");
R("H", "I quit smoking last year. (Use stop.)", ["I stopped smoking last year."], "Stop + -ing = dejar de.", "Stop + -ing = no longer do it.");

save(process.argv[2]);
