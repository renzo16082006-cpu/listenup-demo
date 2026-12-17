// Tanda 1: to be, orden en preguntas, past simple con did. Uso: node batch1.js <topics.json>
const { topic, C, T, E, P, O, M, R, save } = require("./lib");

// ================= TO BE =================
topic("to-be", "Am, is, are and there is / there are", "The verb to be: I am, she is, they are, and there is / there are.",
  [
    "Am, is, are: **I am**, **he / she / it is**, **you / we / they are**. Contracciones: I'm, she's, they're. || I**'m** from Spain. || She**'s** a nurse. || We**'re** late.",
    "Negativa: **not** detrás de be (**isn't**, **aren't**, **I'm not**). Sin do. || He **isn't** at home. || They **aren't** ready. || I**'m not** tired. (~~I amn't tired.~~)",
    "Preguntas: se da la vuelta: **Am / Is / Are** + sujeto. || **Is** she your sister? || **Are** you OK? || Where **is** the bathroom?",
    "Cuándo va be: con **adjetivos** (tired, hungry), **lugares** (at home), **profesiones** (a doctor), la **edad** y **de dónde eres**. || I**'m** 20. (~~I have 20 years.~~) || She**'s** hungry. (~~She has hungry.~~) || We**'re** from Peru.",
    "There is / there are: para decir que **hay** algo. **There is** + singular o incontable, **there are** + plural. || **There's** a bank near here. || **There are** two cats in the garden. || **Is there** a lift? — No, **there isn't**.",
    "Be o do, nunca los dos: si la frase lleva be, no hay do. || ~~Do you are tired?~~ → **Are** you tired? || ~~She doesn't is here.~~ → She **isn't** here.",
  ],
  [
    "Am, is, are: **I am**, **he / she / it is**, **you / we / they are**. Short forms: I'm, she's, they're. || I**'m** from Spain. || She**'s** a nurse. || We**'re** late.",
    "Negative: **not** after be (**isn't**, **aren't**, **I'm not**). No do. || He **isn't** at home. || They **aren't** ready. || I**'m not** tired. (~~I amn't tired.~~)",
    "Questions: swap them round: **Am / Is / Are** + subject. || **Is** she your sister? || **Are** you OK? || Where **is** the bathroom?",
    "When to use be: with **adjectives** (tired, hungry), **places** (at home), **jobs** (a doctor), your **age** and **where you're from**. || I**'m** 20. (~~I have 20 years.~~) || She**'s** hungry. (~~She has hungry.~~) || We**'re** from Peru.",
    "There is / there are: to say that something **exists**. **There is** + singular or uncountable, **there are** + plural. || **There's** a bank near here. || **There are** two cats in the garden. || **Is there** a lift? — No, **there isn't**.",
    "Be or do, never both: if the sentence has be, there's no do. || ~~Do you are tired?~~ → **Are** you tired? || ~~She doesn't is here.~~ → She **isn't** here.",
  ]);
C("E", "I ___ from Spain.", ["am", "is", "are"], "Con I va am.", "With I use am.");
C("E", "She ___ a doctor.", ["is", "am", "are"], "Con she va is.", "With she use is.");
C("E", "They ___ my friends.", ["are", "is", "am"], "Con they va are.", "With they use are.");
C("E", "___ you hungry?", ["Are", "Is", "Do"], "Pregunta con be: Are + you. Hungry no es un verbo, así que no va do.", "A question with be: Are + you. Hungry isn't a verb, so no do.");
C("E", "My brother ___ at home.", ["is", "are", "am"], "My brother = he: is.", "My brother = he: is.");
C("E", "It ___ cold today.", ["is", "are", "am"], "Con it va is.", "With it use is.");
C("E", "There ___ a dog in the garden.", ["is", "are", "am"], "A dog es singular: there is.", "A dog is singular: there is.");
C("E", "There ___ three books on the table.", ["are", "is", "am"], "Three books es plural: there are.", "Three books is plural: there are.");
T("E", "I ___ (be) tired.", ["am"], "Con I va am (I'm).", "With I use am (I'm).");
T("E", "My parents ___ (be) at work.", ["are"], "My parents = they: are.", "My parents = they: are.");
T("E", "He ___ (not / be) happy.", ["isn't", "is not"], "Negativa con he: isn't. Sin do.", "Negative with he: isn't. No do.");
T("E", "___ (be) she your sister?", ["Is"], "Pregunta con she: Is she...?", "A question with she: Is she...?");
T("E", "There ___ (be) a park near my house.", ["is"], "A park es singular: there is.", "A park is singular: there is.");
E("E", "She are my best friend.", "are", "Con she va is: She is my best friend.", "With she use is: She is my best friend.");
E("E", "I is ready.", "is", "Con I va am: I am ready.", "With I use am: I am ready.");
P("E", ["We're from Peru.", "We is from Peru.", "We am from Peru."], "Con we va are (we're).", "With we use are (we're).");
P("E", ["There are two cats.", "There is two cats.", "There be two cats."], "Two cats es plural: there are.", "Two cats is plural: there are.");
O("E", "Is your mum at home?", "Pregunta con be: Is + sujeto + el resto.", "A question with be: Is + subject + the rest.");
M("E", ["I", "She", "They"], ["am a student.", "is a nurse.", "are teachers."], "I am, she is, they are.", "I am, she is, they are.");
R("E", "He is a teacher. (Make it a question.)", ["Is he a teacher?"], "Con be se da la vuelta: Is he a teacher?", "With be, swap them: Is he a teacher?");

C("M", "I ___ 25 years old.", ["am", "have", "is"], "La edad va con be: I'm 25. En inglés no se tienen años.", "Age uses be: I'm 25. In English you don't have years.");
C("M", "She ___ hungry.", ["is", "has", "does"], "Hungry es un adjetivo: va con be. She is hungry (no has hungry).", "Hungry is an adjective: it uses be. She is hungry (not has hungry).");
C("M", "___ there a bank near here?", ["Is", "Are", "Does"], "A bank es singular: Is there...?", "A bank is singular: Is there...?");
C("M", "___ there any shops in your street?", ["Are", "Is", "Do"], "Shops es plural: Are there...?", "Shops is plural: Are there...?");
C("M", "My keys ___ in my bag.", ["are", "is", "am"], "My keys es plural: are.", "My keys is plural: are.");
C("M", "— Is he married? — No, he ___.", ["isn't", "doesn't", "aren't"], "Pregunta con is: respuesta corta con isn't.", "A question with is: short answer with isn't.");
C("M", "Where ___ your parents from?", ["are", "do", "is"], "Be from = ser de. Your parents = they: are.", "Be from = come from. Your parents = they: are.");
C("M", "How old ___ your brother?", ["is", "does", "has"], "La edad va con be: How old is...?", "Age uses be: How old is...?");
C("M", "There ___ a lot of people at the party.", ["are", "is", "has"], "People es plural: there are.", "People is plural: there are.");
T("M", "— Is it cold outside? — Yes, it ___.", ["is"], "Respuesta corta con be: Yes, it is.", "Short answer with be: Yes, it is.");
T("M", "My sister and I ___ (not / be) twins.", ["aren't", "are not"], "My sister and I = we: aren't.", "My sister and I = we: aren't.");
T("M", "___ (be) there a lift in this building?", ["Is"], "A lift es singular: Is there...?", "A lift is singular: Is there...?");
T("M", "There ___ (not / be) any milk in the fridge.", ["isn't", "is not"], "Milk es incontable: va como singular. There isn't any milk.", "Milk is uncountable: it works like singular. There isn't any milk.");
T("M", "What time ___ (be) it?", ["is"], "La hora va con it is: What time is it?", "The time uses it is: What time is it?");
E("M", "I have 20 years.", "have", "La edad va con be: I'm 20 (years old).", "Age uses be: I'm 20 (years old).");
E("M", "Do you are tired?", "Do", "Con be no hay do: Are you tired?", "With be there's no do: Are you tired?");
P("M", ["Is there a bank near here?", "Are there a bank near here?", "There is a bank near here?"], "Pregunta: Is there + singular.", "Question: Is there + singular.");
O("M", "Where are your parents from?", "Where + are + sujeto + from.", "Where + are + subject + from.");
R("M", "There are some eggs in the fridge. (Make it negative.)", ["There aren't any eggs in the fridge.", "There are not any eggs in the fridge.", "There are no eggs in the fridge."], "Negativa: there aren't + any (some pasa a any).", "Negative: there aren't + any (some becomes any).");
M("M", ["I", "My parents", "My sister"], ["am a student.", "are teachers.", "is a nurse."], "I am, my parents (they) are, my sister (she) is.", "I am, my parents (they) are, my sister (she) is.");

C("H", "The news ___ really good.", ["is", "are", "have"], "News parece plural, pero es incontable: va con is.", "News looks plural, but it's uncountable: it takes is.");
C("H", "Everybody ___ here.", ["is", "are", "am"], "Everybody va como singular: is.", "Everybody works like singular: is.");
C("H", "There ___ some water on the floor.", ["is", "are", "have"], "Water es incontable: there is.", "Water is uncountable: there is.");
C("H", "My jeans ___ too long.", ["are", "is", "am"], "Jeans es plural en inglés: are.", "Jeans is plural in English: are.");
C("H", "___ it far from here?", ["Is", "Does", "Are"], "Far es un adjetivo: Is it far?", "Far is an adjective: Is it far?");
C("H", "Why ___ you so angry?", ["are", "do", "does"], "Angry es un adjetivo: Why are you...?", "Angry is an adjective: Why are you...?");
C("H", "There ___ a bus stop and two shops in my street.", ["is", "are", "has"], "Se mira la primera cosa de la lista: a bus stop es singular, así que there is.", "Look at the first thing in the list: a bus stop is singular, so there is.");
C("H", "— Are your friends at the party? — Yes, they ___.", ["are", "do", "is"], "Respuesta corta con be: Yes, they are.", "Short answer with be: Yes, they are.");
T("H", "She ___ (not / be) at home and her phone ___ (be) off.", ["isn't / is", "is not / is"], "She: isn't. Her phone = it: is.", "She: isn't. Her phone = it: is.");
T("H", "How many students ___ (be) there in your class?", ["are"], "Students es plural: are there.", "Students is plural: are there.");
T("H", "My glasses ___ (be) on the table.", ["are"], "Glasses (gafas) es plural: are.", "Glasses is plural: are.");
T("H", "___ (be) the people friendly in your town?", ["Are"], "People es plural: Are the people...?", "People is plural: Are the people...?");
T("H", "What ___ (be) your favourite film?", ["is"], "Your favourite film es singular: is.", "Your favourite film is singular: is.");
E("H", "There is many cars in the street.", "is", "Many cars es plural: there are.", "Many cars is plural: there are.");
E("H", "She doesn't is very tall.", "doesn't", "Con be no hay do: She isn't very tall.", "With be there's no do: She isn't very tall.");
E("H", "I am agree with you.", "am", "Agree es un verbo, no un adjetivo: I agree with you.", "Agree is a verb, not an adjective: I agree with you.");
P("H", ["I'm not hungry.", "I amn't hungry.", "I don't hungry."], "La negativa de I am es I'm not (amn't no existe).", "The negative of I am is I'm not (amn't doesn't exist).");
P("H", ["How old are you?", "How many years do you have?", "How old do you have?"], "La edad va con be: How old are you?", "Age uses be: How old are you?");
O("H", "Are there any shops near here?", "Are there + any + plural.", "Are there + any + plural.");
R("H", "Your shoes are new. (Make it a question.)", ["Are your shoes new?"], "Con be se da la vuelta: Are your shoes new?", "With be, swap them: Are your shoes new?");

// ================= QUESTIONS =================
topic("questions", "Word order in questions", "Where do you live? What is she doing? The order of words in questions.",
  [
    "El orden: (palabra Wh-) + **auxiliar** + **sujeto** + **verbo**. || Where **do you live**? || What **is she doing**? || When **did they arrive**?",
    "El auxiliar: **do / does / did** con verbos normales; **am / is / are / was / were** con be y con -ing; **can, will, have**... si ya están en la frase. || **Does** he work here? || **Is** he working? || **Can** you swim? || **Have** you finished?",
    "Nunca el orden de una frase normal: en la pregunta el auxiliar va **antes** del sujeto. || ~~Where you live?~~ → Where **do you** live? || ~~What she is doing?~~ → What **is she** doing?",
    "Las palabras: **What** (qué), **Where** (dónde), **When** (cuándo), **Who** (quién), **Why** (por qué), **How** (cómo), **Which** (cuál), **Whose** (de quién), **How much / many / often / long / old**. || **How often** do you go to the gym? || **Whose** bag is this?",
    "La preposición al final: en inglés normal va al **final** de la pregunta. || Who are you talking **to**? || Where are you **from**? || What are you looking **for**?",
    "Who / what como sujeto: si who / what es **quien hace** la acción, **no** hay do / did. || **Who lives** here? (~~Who does live here?~~) || **What happened**? (~~What did happen?~~) || Pero: Who **do you** love? (aquí who recibe la acción)",
  ],
  [
    "The order: (Wh- word) + **helper verb** + **subject** + **verb**. || Where **do you live**? || What **is she doing**? || When **did they arrive**?",
    "The helper verb: **do / does / did** with normal verbs; **am / is / are / was / were** with be and -ing; **can, will, have**... if they're already in the sentence. || **Does** he work here? || **Is** he working? || **Can** you swim? || **Have** you finished?",
    "Never the order of a normal sentence: in a question the helper verb goes **before** the subject. || ~~Where you live?~~ → Where **do you** live? || ~~What she is doing?~~ → What **is she** doing?",
    "The words: **What**, **Where**, **When**, **Who**, **Why**, **How**, **Which**, **Whose** (of who), **How much / many / often / long / old**. || **How often** do you go to the gym? || **Whose** bag is this?",
    "The preposition at the end: in normal English it goes at the **end** of the question. || Who are you talking **to**? || Where are you **from**? || What are you looking **for**?",
    "Who / what as the subject: if who / what is **the one doing** the action, there's **no** do / did. || **Who lives** here? (~~Who does live here?~~) || **What happened**? (~~What did happen?~~) || But: Who **do you** love? (here who receives the action)",
  ]);
C("E", "Where ___ you live?", ["do", "are", "does"], "Live es un verbo normal y el sujeto es you: do.", "Live is a normal verb and the subject is you: do.");
C("E", "What ___ your name?", ["is", "do", "are"], "Your name es singular y no hay otro verbo: is.", "Your name is singular and there's no other verb: is.");
C("E", "___ she speak English?", ["Does", "Is", "Do"], "Speak es un verbo normal y she: Does.", "Speak is a normal verb with she: Does.");
C("E", "How old ___ you?", ["are", "do", "have"], "La edad va con be: How old are you?", "Age uses be: How old are you?");
C("E", "What time ___ the film start?", ["does", "is", "do"], "The film = it y start es un verbo normal: does.", "The film = it and start is a normal verb: does.");
C("E", "Where ___ they from?", ["are", "do", "is"], "Be from: Where are they from?", "Be from: Where are they from?");
C("E", "___ you like coffee?", ["Do", "Are", "Does"], "Like es un verbo normal y you: Do.", "Like is a normal verb with you: Do.");
C("E", "When ___ your birthday?", ["is", "does", "are"], "Your birthday es singular y no hay otro verbo: is.", "Your birthday is singular and there's no other verb: is.");
T("E", "Where ___ he work? (do / does)", ["does"], "Con he: does.", "With he: does.");
T("E", "___ (be) you a student?", ["Are"], "A student no es un verbo: Are you...?", "A student isn't a verb: Are you...?");
T("E", "What ___ you want for dinner? (do / does)", ["do"], "Con you: do.", "With you: do.");
T("E", "How ___ (be) you?", ["are"], "How are you? (be con you).", "How are you? (be with you).");
T("E", "Where ___ (be) your keys?", ["are"], "Your keys es plural: are.", "Your keys is plural: are.");
E("E", "Where does you live?", "does", "Con you va do: Where do you live?", "With you use do: Where do you live?");
E("E", "What is you doing?", "is", "Con you va are: What are you doing?", "With you use are: What are you doing?");
P("E", ["Where do you work?", "Where you work?", "Where you do work?"], "Wh- + do + sujeto + verbo.", "Wh- + do + subject + verb.");
P("E", ["Is she your sister?", "She is your sister?", "Does she your sister?"], "Con be se da la vuelta: Is she...?", "With be, swap them: Is she...?");
O("E", "What time do you get up?", "What time + do + you + get up.", "What time + do + you + get up.");
M("E", ["Who", "How many", "Whose"], ["is that man?", "brothers have you got?", "phone is this?"], "Who = quién; How many + plural; Whose + cosa = de quién.", "Who = which person; How many + plural; Whose + thing = of who.");
R("E", "You live in Madrid. (Make it a question.)", ["Do you live in Madrid?"], "Do + you + live.", "Do + you + live.");

C("M", "What ___ she doing now?", ["is", "does", "do"], "Doing (-ing) va con be: What is she doing?", "Doing (-ing) goes with be: What is she doing?");
C("M", "Where ___ you go last summer?", ["did", "do", "were"], "Pasado (last summer) con un verbo normal: did.", "Past (last summer) with a normal verb: did.");
C("M", "___ you finished your homework?", ["Have", "Did", "Are"], "Finished aquí es participio: present perfect con have.", "Finished here is a past participle: present perfect with have.");
C("M", "___ they come to the party tomorrow?", ["Will", "Do", "Are"], "Futuro (tomorrow): Will they come...?", "Future (tomorrow): Will they come...?");
C("M", "Who are you talking ___?", ["to", "at", "on"], "Talk to: la preposición va al final.", "Talk to: the preposition goes at the end.");
C("M", "Where are you ___?", ["from", "of", "in"], "Be from = ser de. Where are you from?", "Be from = where you were born. Where are you from?");
C("M", "How ___ do you go to the cinema?", ["often", "many", "much"], "How often = con qué frecuencia.", "How often = how many times.");
C("M", "How ___ brothers have you got?", ["many", "much", "often"], "Brothers es contable y plural: how many.", "Brothers is countable and plural: how many.");
C("M", "___ bag is this?", ["Whose", "Who", "Who's"], "Whose = de quién. Who's = who is.", "Whose = of who. Who's = who is.");
T("M", "What ___ you do last weekend? (do / did)", ["did"], "Last weekend es pasado: did.", "Last weekend is past: did.");
T("M", "___ she ___ (work) at the moment?", ["Is / working"], "At the moment = ahora: Is she working?", "At the moment = now: Is she working?");
T("M", "Where ___ (be) you yesterday?", ["were"], "Pasado de be con you: were.", "Past of be with you: were.");
T("M", "How long ___ the journey ___ (take)?", ["does / take"], "The journey = it: does + take.", "The journey = it: does + take.");
T("M", "___ you swim? (can)", ["Can"], "Can hace la pregunta solo: Can you swim?", "Can makes the question on its own: Can you swim?");
E("M", "Where did you went?", "went", "Después de did va el verbo base: Where did you go?", "After did use the base verb: Where did you go?");
E("M", "Why does she crying?", "does", "Crying (-ing) va con be: Why is she crying?", "Crying (-ing) goes with be: Why is she crying?");
P("M", ["What are you looking for?", "What you are looking for?", "What do you looking for?"], "Are + you + looking, y for al final.", "Are + you + looking, and for at the end.");
P("M", ["Where did you buy it?", "Where did you bought it?", "Where you bought it?"], "Did + sujeto + verbo base.", "Did + subject + base verb.");
O("M", "How often do you go to the gym?", "How often + do + you + go.", "How often + do + you + go.");
R("M", "She lives in London. (Ask with Where.)", ["Where does she live?"], "Where + does + she + live (sin -s).", "Where + does + she + live (no -s).");

C("H", "Who ___ next door?", ["lives", "does live", "do live"], "Who es el sujeto (quién vive): sin does. Who lives...?", "Who is the subject (the one who lives): no does. Who lives...?");
C("H", "What ___ to your phone?", ["happened", "did happen", "did it happen"], "What es el sujeto: sin did. What happened?", "What is the subject: no did. What happened?");
C("H", "Who ___ you call last night?", ["did", "called", "do"], "Aquí you es el sujeto y who recibe la llamada: Who did you call?", "Here you is the subject and who receives the call: Who did you call?");
C("H", "Who ___ the window?", ["broke", "did break", "does broke"], "Who es el sujeto: verbo en pasado sin did. Who broke...?", "Who is the subject: past verb with no did. Who broke...?");
C("H", "What ___ you thinking about?", ["are", "do", "does"], "Thinking (-ing) va con be: What are you thinking about?", "Thinking (-ing) goes with be: What are you thinking about?");
C("H", "How long ___ you been waiting?", ["have", "are", "did"], "Been + -ing: present perfect continuous con have.", "Been + -ing: present perfect continuous with have.");
C("H", "Which bus ___ to the airport?", ["goes", "does go", "go"], "Which bus es el sujeto: sin does. Which bus goes...?", "Which bus is the subject: no does. Which bus goes...?");
C("H", "Who ___ you love most?", ["do", "does", "are"], "You es el sujeto (tú quieres): Who do you love?", "You is the subject (you love): Who do you love?");
T("H", "Who ___ (write) Romeo and Juliet?", ["wrote"], "Who es el sujeto: pasado sin did. Who wrote...?", "Who is the subject: past with no did. Who wrote...?");
T("H", "What ___ (happen) last night?", ["happened"], "What es el sujeto: What happened?", "What is the subject: What happened?");
T("H", "Who ___ she ___ (meet) at the party?", ["did / meet"], "She es el sujeto: did + meet.", "She is the subject: did + meet.");
T("H", "How much ___ these shoes ___ (cost)?", ["do / cost"], "These shoes = they: do + cost.", "These shoes = they: do + cost.");
T("H", "What ___ you ___ (talk) about right now?", ["are / talking"], "Right now: are + talking.", "Right now: are + talking.");
E("H", "Who did break the window?", "did", "Who es el sujeto: Who broke the window?", "Who is the subject: Who broke the window?");
E("H", "Where does your parents live?", "does", "Your parents = they: Where do your parents live?", "Your parents = they: Where do your parents live?");
E("H", "How many people did come to the party?", "did", "How many people es el sujeto: How many people came?", "How many people is the subject: How many people came?");
P("H", ["Who told you that?", "Who did tell you that?", "Who did told you that?"], "Who es el sujeto: Who told you?", "Who is the subject: Who told you?");
P("H", ["Do you know where she lives?", "Do you know where does she live?", "Do you know where lives she?"], "Dentro de otra pregunta (Do you know...?) el orden es normal: where she lives.", "Inside another question (Do you know...?) the order is normal: where she lives.");
O("H", "Who are you talking to?", "Who + are + you + talking + to (al final).", "Who + are + you + talking + to (at the end).");
R("H", "Someone ate my sandwich. (Ask with Who.)", ["Who ate my sandwich?"], "Who es el sujeto: Who ate...? sin did.", "Who is the subject: Who ate...? with no did.");

// ================= PAST SIMPLE DID =================
topic("past-simple-did", "Past simple: did, didn't and irregular verbs", "Did you go? I didn't go. Was and were. The most common irregular verbs.",
  [
    "Afirmativa: el verbo en pasado: **-ed** (worked, played) o **irregular** (went, saw, had). Igual para todos los sujetos y sin did. || I **worked** yesterday. || She **went** to Paris. || They **had** a party.",
    "Negativa: **didn't** + verbo **base** (sin -ed y sin la forma irregular). || I **didn't work**. (~~didn't worked~~) || She **didn't go**. (~~didn't went~~)",
    "Preguntas: **Did** + sujeto + verbo **base**: el pasado ya está en did. || **Did** you **see** the film? || Where **did** they **go**? || What **did** she **say**?",
    "Respuestas cortas: **Yes, I did. / No, I didn't.** || Did he call you? — Yes, he **did**. || Did you like it? — No, I **didn't**.",
    "Con be no hay did: **was / were**. Negativa wasn't / weren't; pregunta Was / Were + sujeto. || I **was** tired. || They **weren't** at home. || **Were** you late? (~~Did you were late?~~)",
    "Irregulares frecuentes: go → **went**, have → **had**, see → **saw**, eat → **ate**, buy → **bought**, take → **took**, make → **made**, get → **got**, come → **came**, say → **said**, do → **did**, know → **knew**, write → **wrote**, think → **thought**. || We **bought** a car. || He **said** hello.",
    "Ortografía de -ed: stop → **stopped**, study → **studied**, live → **lived**. || She **studied** all night. || The bus **stopped**.",
  ],
  [
    "Positive: the verb in the past: **-ed** (worked, played) or **irregular** (went, saw, had). The same for every subject, with no did. || I **worked** yesterday. || She **went** to Paris. || They **had** a party.",
    "Negative: **didn't** + **base** verb (no -ed and no irregular form). || I **didn't work**. (~~didn't worked~~) || She **didn't go**. (~~didn't went~~)",
    "Questions: **Did** + subject + **base** verb: the past is already in did. || **Did** you **see** the film? || Where **did** they **go**? || What **did** she **say**?",
    "Short answers: **Yes, I did. / No, I didn't.** || Did he call you? — Yes, he **did**. || Did you like it? — No, I **didn't**.",
    "With be there's no did: **was / were**. Negative wasn't / weren't; question Was / Were + subject. || I **was** tired. || They **weren't** at home. || **Were** you late? (~~Did you were late?~~)",
    "Common irregular verbs: go → **went**, have → **had**, see → **saw**, eat → **ate**, buy → **bought**, take → **took**, make → **made**, get → **got**, come → **came**, say → **said**, do → **did**, know → **knew**, write → **wrote**, think → **thought**. || We **bought** a car. || He **said** hello.",
    "Spelling of -ed: stop → **stopped**, study → **studied**, live → **lived**. || She **studied** all night. || The bus **stopped**.",
  ]);
C("E", "I ___ to the cinema yesterday.", ["went", "go", "goed"], "Pasado de go: went (irregular).", "Past of go: went (irregular).");
C("E", "She ___ TV last night.", ["watched", "watch", "watches"], "Last night = pasado: watch + -ed.", "Last night = past: watch + -ed.");
C("E", "We ___ a great time.", ["had", "have", "haved"], "Pasado de have: had.", "Past of have: had.");
C("E", "They ___ go to school yesterday.", ["didn't", "don't", "weren't"], "Pasado negativo con un verbo normal: didn't + go.", "Past negative with a normal verb: didn't + go.");
C("E", "___ you see the match?", ["Did", "Do", "Were"], "Pregunta en pasado: Did + you + see.", "Past question: Did + you + see.");
C("E", "He didn't ___ his homework.", ["do", "did", "does"], "Después de didn't, verbo base: do.", "After didn't, the base verb: do.");
C("E", "I ___ tired yesterday.", ["was", "were", "did"], "Pasado de be con I: was.", "Past of be with I: was.");
C("E", "___ they at home last night?", ["Were", "Did", "Was"], "At home no es un verbo: pasado de be con they: Were.", "At home isn't a verb: past of be with they: Were.");
T("E", "We ___ (play) football last Sunday.", ["played"], "Play + -ed: played.", "Play + -ed: played.");
T("E", "She ___ (not / call) me.", ["didn't call", "did not call"], "Negativa: didn't + call.", "Negative: didn't + call.");
T("E", "___ you ___ (like) the film?", ["Did / like"], "Pregunta: Did + you + like.", "Question: Did + you + like.");
T("E", "I ___ (buy) a new phone last week.", ["bought"], "Pasado de buy: bought (irregular).", "Past of buy: bought (irregular).");
T("E", "My parents ___ (be) in Italy last month.", ["were"], "My parents = they: were.", "My parents = they: were.");
E("E", "I didn't went to school.", "went", "Después de didn't va el verbo base: didn't go.", "After didn't use the base verb: didn't go.");
E("E", "Did you saw her?", "saw", "Después de did va el verbo base: Did you see her?", "After did use the base verb: Did you see her?");
P("E", ["Did she come?", "Did she came?", "Does she came?"], "Did + verbo base: Did she come?", "Did + base verb: Did she come?");
P("E", ["We weren't at home.", "We didn't at home.", "We wasn't at home."], "Pasado de be con we: weren't.", "Past of be with we: weren't.");
O("E", "Where did you go yesterday?", "Where + did + you + go.", "Where + did + you + go.");
M("E", ["She", "Did she", "She wasn't"], ["called me yesterday.", "call you yesterday?", "at home yesterday."], "Afirmativa: called. Pregunta: Did + call. Wasn't + algo que no es un verbo.", "Positive: called. Question: Did + call. Wasn't + something that isn't a verb.");
R("E", "He worked yesterday. (Make it negative.)", ["He didn't work yesterday.", "He did not work yesterday."], "Negativa: didn't + work (worked pierde -ed).", "Negative: didn't + work (worked loses -ed).");

C("M", "What ___ you do last weekend?", ["did", "do", "were"], "Pasado (last weekend): What did you do?", "Past (last weekend): What did you do?");
C("M", "She ___ a letter to her grandma.", ["wrote", "writed", "write"], "Pasado de write: wrote.", "Past of write: wrote.");
C("M", "We ___ the bus to the airport.", ["took", "taked", "take"], "Pasado de take: took.", "Past of take: took.");
C("M", "— Did you enjoy the party? — Yes, I ___.", ["did", "was", "enjoyed"], "Respuesta corta a Did...?: Yes, I did.", "Short answer to Did...?: Yes, I did.");
C("M", "He ___ very happy with the result.", ["wasn't", "didn't", "doesn't"], "Happy no es un verbo: pasado de be, wasn't.", "Happy isn't a verb: past of be, wasn't.");
C("M", "Where ___ you born?", ["were", "did", "was"], "Born va con be: Where were you born?", "Born goes with be: Where were you born?");
C("M", "I ___ know the answer.", ["didn't", "wasn't", "haven't"], "Know es un verbo normal: didn't know.", "Know is a normal verb: didn't know.");
C("M", "They ___ me a present.", ["gave", "gived", "give"], "Pasado de give: gave.", "Past of give: gave.");
C("M", "She ___ for the exam all night.", ["studied", "studyed", "study"], "Study: la y pasa a i: studied.", "Study: the y becomes i: studied.");
T("M", "What ___ he ___ (say)?", ["did / say"], "Did + he + say (no said).", "Did + he + say (not said).");
T("M", "I ___ (think) it was a good idea.", ["thought"], "Pasado de think: thought.", "Past of think: thought.");
T("M", "— Were you at work? — No, I ___.", ["wasn't", "was not"], "Pregunta con were: No, I wasn't.", "A question with were: No, I wasn't.");
T("M", "The train ___ (stop) in the middle of nowhere.", ["stopped"], "Stop dobla la p: stopped.", "Stop doubles the p: stopped.");
T("M", "How ___ you ___ (get) home last night?", ["did / get"], "Did + you + get.", "Did + you + get.");
E("M", "She didn't knew the answer.", "knew", "Después de didn't: know. She didn't know.", "After didn't: know. She didn't know.");
E("M", "Did you were at home?", "Did", "Con be no hay did: Were you at home?", "With be there's no did: Were you at home?");
E("M", "We buyed a new car.", "buyed", "Buy es irregular: bought.", "Buy is irregular: bought.");
P("M", ["Where were you born?", "Where did you born?", "Where did you were born?"], "Born va con be: Where were you born?", "Born goes with be: Where were you born?");
O("M", "What did she say to you?", "What + did + she + say.", "What + did + she + say.");
R("M", "They saw the film. (Make it a question.)", ["Did they see the film?"], "Did + they + see (saw vuelve a see).", "Did + they + see (saw goes back to see).");

C("H", "Who ___ you that?", ["told", "did tell", "did told"], "Who es el sujeto: sin did. Who told you that?", "Who is the subject: no did. Who told you that?");
C("H", "I ___ to call you, but I forgot.", ["wanted", "did want", "was want"], "Afirmativa en pasado: wanted, sin did.", "Positive past: wanted, with no did.");
C("H", "What ___ wrong?", ["went", "did go", "did went"], "What es el sujeto: What went wrong?", "What is the subject: What went wrong?");
C("H", "___ it rain a lot on your holiday?", ["Did", "Was", "Were"], "Rain es un verbo normal: Did it rain...?", "Rain is a normal verb: Did it rain...?");
C("H", "They ___ in London for three years, then they moved.", ["lived", "did live", "were live"], "Afirmativa en pasado: lived.", "Positive past: lived.");
C("H", "I ___ my keys yesterday and I still can't find them.", ["lost", "losed", "did lose"], "Pasado de lose: lost.", "Past of lose: lost.");
C("H", "He ___ late, so he took a taxi.", ["was", "did", "had"], "Late es un adjetivo: he was late.", "Late is an adjective: he was late.");
C("H", "The food ___ very good.", ["wasn't", "didn't", "weren't"], "The food = it y good es un adjetivo: wasn't.", "The food = it and good is an adjective: wasn't.");
T("H", "She ___ (not / be) at home, so I ___ (leave) a message.", ["wasn't / left", "was not / left"], "At home: wasn't. Pasado de leave: left.", "At home: wasn't. Past of leave: left.");
T("H", "Why ___ you come to the party? (do, negative)", ["didn't", "did not"], "Why didn't you come...?", "Why didn't you come...?");
T("H", "We ___ (eat) out and then we ___ (go) dancing.", ["ate / went"], "Pasados irregulares: ate y went.", "Irregular pasts: ate and went.");
T("H", "___ (be) the shops open yesterday?", ["Were"], "The shops = they y open es adjetivo aquí: Were.", "The shops = they and open is an adjective here: Were.");
T("H", "Who ___ (make) this cake? It's delicious.", ["made"], "Who es el sujeto: made, sin did.", "Who is the subject: made, with no did.");
E("H", "Who did make this mess?", "did", "Who es el sujeto: Who made this mess?", "Who is the subject: Who made this mess?");
E("H", "We was very tired after the trip.", "was", "Con we: were.", "With we: were.");
E("H", "Where did you bought those shoes?", "bought", "Después de did: buy.", "After did: buy.");
P("H", ["I didn't have time.", "I wasn't have time.", "I didn't had time."], "Have es un verbo normal: didn't have.", "Have is a normal verb: didn't have.");
P("H", ["Did you have a good weekend?", "Were you have a good weekend?", "Did you had a good weekend?"], "Did + you + have.", "Did + you + have.");
O("H", "Why didn't you tell me?", "Why + didn't + you + tell.", "Why + didn't + you + tell.");
R("H", "She was at the party. (Make it a question.)", ["Was she at the party?"], "Con be se da la vuelta: Was she...?", "With be, swap them: Was she...?");

save(process.argv[2]);
