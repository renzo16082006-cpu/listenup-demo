import { expect, type Page, test } from "@playwright/test";

/**
 * Genera las capturas del README en docs/screenshots (`npm run screenshots`). No comprueba nada
 * nuevo: recorre la app como un usuario y fotografía cada pantalla.
 */
const OUT = "../docs/screenshots";

async function shot(page: Page, name: string) {
  // Deja terminar las animaciones de entrada antes de la foto.
  await page.waitForTimeout(700);
  await page.screenshot({ path: `${OUT}/${name}.png` });
}

test.use({ colorScheme: "light" });

test("screenshots", async ({ page }) => {
  // Portada.
  await page.goto("/");
  await expect(
    page.getByRole("heading", { name: /how it works/i }),
  ).toBeVisible();
  // Los textos se escriben letra a letra: se espera a que acaben.
  await page.waitForTimeout(5000);
  await shot(page, "01-landing");

  // Dictado: la primera demo con "Show answer", que escribe la frase en los propios huecos.
  await page.locator("#demo").getByRole("link").first().click();
  await expect(page.getByText(/part 1 of \d+/i)).toBeVisible();
  await page.getByRole("button", { name: "Show answer" }).click();
  await expect(page.getByText("The answer is in the boxes.")).toBeVisible();
  await shot(page, "02-dictation");

  // Catálogo de escenas (las de voz no tienen miniatura de YouTube).
  await page.goto("/clips");
  await expect(page.getByRole("button", { name: "All scenes" })).toBeVisible();
  await shot(page, "06-clips");

  // Progreso de un invitado que acaba de practicar una escena.
  await page.goto("/login");
  await page.getByRole("button", { name: "Try it as a guest" }).click();
  await expect(page.getByText("Suggested:", { exact: false })).toBeVisible();
  await shot(page, "07-today");

  // Un tema de gramática (solo con cuenta): las reglas al lado del ejercicio.
  await page.goto("/grammar/present-perfect");
  await expect(page.getByText("Exercise 1 of", { exact: false })).toBeVisible();
  await shot(page, "08-grammar");
  await page.goto("/");
  await page.getByRole("button", { name: /continue practicing/i }).click();
  await page.getByRole("textbox", { name: /part 1, word 1 of/i }).fill("hello");
  const finish = page.getByRole("button", { name: "Finish scene" });
  while (!(await finish.isVisible())) {
    await page.getByRole("button", { name: /skip|next part/i }).click();
  }
  await finish.click();
  await expect(page.getByText(/scene finished|well done/i)).toBeVisible();
  // Tres palabras de la escena a My words (si Wiktionary no da la traducción, se escribe).
  const sentenceWords = page
    .getByRole("list", { name: "Words of the sentence" })
    .getByRole("button");
  const saveButton = page.getByRole("button", {
    name: /^Save “.+” to My words$/,
  });
  const translation = page.getByLabel(/write the translation/i);
  for (const index of [0, 2, 4]) {
    const chosen = sentenceWords.nth(index);
    await chosen.click();
    await saveButton.click();
    // Guardada, sale el aviso; si Wiktionary no la traduce, se escribe a mano.
    const saved = page.getByRole("status").filter({ hasText: /Saved to My words/ });
    await expect(saved.or(translation)).toBeVisible();
    if (await translation.isVisible()) {
      await translation.fill("(traducción)");
      await saveButton.click();
      await expect(saved).toBeVisible();
    }
  }
  await page.getByRole("link", { name: "Progress" }).click();
  await expect(
    page.getByRole("heading", { name: "XP per week" }),
  ).toBeVisible();
  await shot(page, "03-progress");

  await page.getByRole("link", { name: "My words" }).click();
  await expect(page.getByRole("heading", { name: "My words" })).toBeVisible();
  await expect(page.getByRole("link", { name: /practice \d+ cards?/i })).toBeVisible();
  await shot(page, "09-words");

  // Las tarjetas: la primera, ya girada.
  await page.getByRole("link", { name: /practice \d+ cards?/i }).click();
  await page.getByRole("button", { name: "Start" }).click();
  await expect(page.getByText(/card 1 of/i)).toBeVisible();
  await page.keyboard.press(" ");
  await expect(page.getByRole("button", { name: /i knew it/i })).toBeVisible();
  await shot(page, "11-cards");

  await page.getByRole("link", { name: "Grammar" }).click();
  await expect(page.getByRole("button", { name: /Basic/ })).toBeVisible();
  await shot(page, "10-grammar-topics");
});

test.describe("dark mode", () => {
  test.use({ colorScheme: "dark" });

  test("screenshot", async ({ page }) => {
    await page.goto("/");
    await expect(
      page.getByRole("heading", { name: /how it works/i }),
    ).toBeVisible();
    // Los textos se escriben letra a letra: se espera a que acaben.
    await page.waitForTimeout(5000);
    await shot(page, "04-dark-mode");
  });
});

test.describe("mobile", () => {
  test.use({ viewport: { width: 390, height: 844 }, colorScheme: "light" });

  test("screenshot", async ({ page }) => {
    await page.goto("/");
    await page.locator("#demo").getByRole("link").first().click();
    await expect(page.getByText(/part 1 of \d+/i)).toBeVisible();
    await shot(page, "05-mobile");
  });
});
