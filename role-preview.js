// Compare the two typographic hierarchies with ?roles=verbs.
if (new URLSearchParams(location.search).get("roles") === "verbs") {
  document.getElementById("manifesto")?.classList.add("roles-verbs");
  for (const row of document.querySelectorAll(".manifesto-row")) {
    const verb = row.querySelector(".role-verb");
    const title = row.querySelector(".role-title");
    const word = title.parentElement;
    verb.replaceWith(title);
    word.append(verb);
  }
  for (const link of document.querySelectorAll(".manifesto-row, .role-back, .peer")) {
    link.search = "?roles=verbs";
  }
}

// Private comparison link. The main copy stays in the HTML.
if (new URLSearchParams(location.search).get("line") === "9") {
  const line = document.querySelector("#manifesto .core-text");
  if (line) line.textContent = "Мы знаем, как устроена отрасль. Учитываем, как устроено ваше предприятие.";
  for (const link of document.querySelectorAll(".manifesto-row, .role-back, .peer")) {
    const target = new URL(link.href);
    target.searchParams.set("line", "9");
    link.href = target.href;
  }
}
