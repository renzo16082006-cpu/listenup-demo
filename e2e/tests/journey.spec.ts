import { expect, type Locator, test } from "@playwright/test";

/**
 * El recorrido principal de la demo: entrar como invitado → hacer un dictado → ver el progreso. Usa
 * las escenas que trae la app (seed/clips.json); cada ejecución crea un invitado nuevo.
 */
test("a guest gets in with one click, does a dictation and sees it in their progress", async ({
  page,
}) => {
  // 1. Invitado desde la portada: sin email ni contraseña.
  await page.goto("/");
  await expect(
    page.getByRole("heading", { name: /how it works/i }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Try it as a guest" }).first().click();
  await expect(page.getByRole("heading", { name: "Hi, Guest!" })).toBeVisible();
  await expect(page.getByText(/deleted after 24 hours/)).toBeVisible();

  // 2. Un dictado: escribir en los huecos de la primera parte, comprobarla y terminar la escena.
  await page.getByRole("button", { name: /continue practicing/i }).click();
  await expect(page).toHaveURL(/\/practice\/\d+/);
  await expect(page.getByText(/part 1 of \d+/i)).toBeVisible();
  await page.getByRole("textbox", { name: /part 1, word 1 of/i }).fill("hello");
  await page.getByRole("button", { name: "Check", exact: true }).click();
  await expect(page.getByText(/not yet|correct!/i)).toBeVisible();

  const finish = page.getByRole("button", { name: "Finish scene" });
  while (!(await finish.isVisible())) {
    await page.getByRole("button", { name: /skip|next part/i }).click();
  }
  await finish.click();
  await expect(page.getByText(/scene finished|well done/i)).toBeVisible();

  // 3. El intento aparece en el progreso.
  await page.getByRole("link", { name: "Progress" }).click();
  await expect(
    page.getByRole("heading", { name: "Your progress" }),
  ).toBeVisible();
  await expect(
    page.getByText("0 of 1 try passed", { exact: true }),
  ).toBeVisible();
  await expect(page.getByRole("link", { name: "Practice again" })).toHaveCount(
    1,
  );
});

test("a guest can open a free demo scene without an account", async ({
  page,
}) => {
  await page.goto("/");

  await page.getByRole("link", { name: "Try a free scene" }).click();
  // Las demos tienen título propio: se elige la primera de la lista.
  await page.locator("#demo").getByRole("link").first().click();

  await expect(page).toHaveURL(/\/practice\/\d+\?list=demo/);
  await expect(page.getByText(/part 1 of \d+/i)).toBeVisible();
});

test("the landing page types its texts as they come into view", async ({
  page,
}) => {
  // Lo ya escrito: el primer trozo de cada parte (el resto está, pero invisible).
  const typed = (locator: Locator) =>
    locator.evaluate((element) =>
      [
        ...element.querySelectorAll(
          '[aria-hidden="true"] > span > span:first-child',
        ),
      ]
        .map((span) => span.textContent)
        .join(""),
    );
  const heading = "Understand English the way people really speak it";
  const h1 = page.locator("h1");
  const last = page.getByRole("heading", {
    name: "Ready to train your ear every day?",
  });

  await page.goto("/");
  expect((await typed(h1)).length).toBeLessThan(heading.length);
  await expect.poll(() => typed(h1), { timeout: 6000 }).toBe(heading);

  // El título del final no se escribe hasta que se baja hasta él.
  expect(await typed(last)).toBe("");
  await last.scrollIntoViewIfNeeded();
  await expect
    .poll(() => typed(last), { timeout: 6000 })
    .toBe("Ready to train your ear every day?");
});

test("there is no sign-up and a guest can not open the admin panel", async ({
  page,
}) => {
  await page.goto("/register");
  await expect(page).toHaveURL(/\/login$/);
  await expect(page.getByLabel("Name")).toHaveCount(0);
  await expect(page.getByRole("link", { name: /sign up/i })).toHaveCount(0);

  await page.getByRole("button", { name: "Try it as a guest" }).click();
  await expect(page.getByRole("heading", { name: "Hi, Guest!" })).toBeVisible();
  await page.goto("/admin");
  await expect(page.getByRole("alert")).toContainText("only for admins");
});

test("a guest takes the exam: listening, grammar and a result with what to review", async ({
  page,
}) => {
  await page.goto("/login?next=/exam");
  await page.getByRole("button", { name: "Try it as a guest" }).click();

  await page.getByRole("button", { name: "Start the exam" }).click();
  await expect(page.getByText("Part 1 · Listening")).toBeVisible();
  // Cuántas preguntas tiene cada parte ("1 of 10"); depende de los clips de la base de datos.
  const listening = Number(
    (await page.getByText(/^1 of \d+$/).textContent())?.split(" of ")[1],
  );
  // Sin escribir nada: lo que importa aquí es el recorrido, no la nota. Cada paso espera a que se
  // vea la pregunta siguiente (la corrección va al servidor y tarda un poco).
  for (let question = 1; question <= listening; question++) {
    await expect(page.getByText(`${question} of ${listening}`)).toBeVisible();
    await page
      .getByRole("button", {
        name: /next sentence|skip this sentence|go to grammar/i,
      })
      .click();
  }

  await expect(page.getByText("Part 2 · Grammar")).toBeVisible();
  for (let question = 1; question <= 10; question++) {
    const card = page.getByRole("form", { name: `Exercise ${question} of 10` });
    await expect(card).toBeVisible();
    // Elegir (palabra o frase), ordenar palabras, tocar la palabra que está mal, unir mitades o
    // escribir (uno o más huecos, o la frase entera).
    const options = card
      .getByRole("group", { name: "Options" })
      .getByRole("button");
    const words = card
      .getByRole("group", { name: "Words" })
      .getByRole("button");
    const sentence = card
      .getByRole("group", { name: "Sentence" })
      .getByRole("button");
    const endings = card.getByRole("combobox");
    if ((await options.count()) > 0) {
      await options.first().click();
    } else if ((await words.count()) > 0) {
      while ((await words.count()) > 0) {
        await words.first().click();
      }
      await card.getByRole("button", { name: "Check" }).click();
    } else if ((await sentence.count()) > 0) {
      await sentence.first().click();
    } else if ((await endings.count()) > 0) {
      for (const ending of await endings.all()) {
        await ending.selectOption({ index: 1 });
      }
      await card.getByRole("button", { name: "Check" }).click();
    } else {
      for (const box of await card.getByRole("textbox").all()) {
        await box.fill("test");
      }
      await card.getByRole("button", { name: "Check" }).click();
    }
    await card.getByRole("button", { name: /^next$|see my result/i }).click();
  }

  await expect(
    page.getByRole("heading", { name: "Your result" }),
  ).toBeVisible();

  await expect(
    page.getByRole("heading", { name: "Scenes to practice" }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Take another exam" }),
  ).toBeVisible();
});
