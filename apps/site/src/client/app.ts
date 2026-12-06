import { inject } from "@vercel/analytics";

import { celebrate } from "./celebrate";
import { introduction, sendInquiry } from "./intake";
import { setupSearch } from "./search";

declare const FORMSPREE_ENDPOINT: string;

setupSearch();

if (!/^(localhost|127\.0\.0\.1)$/.test(location.hostname)) {
  inject({
    mode: "production",
    beforeSend: (event) => {
      const url = new URL(event.url);
      // Keep intake query parameters and calculator fragments out of analytics.
      url.search = "";
      url.hash = "";
      return { ...event, url: url.toString() };
    },
  });
}

// Reserve the header’s space so pinning it does not shift page content.
const header = document.querySelector<HTMLElement>(".site-header")!;
const headerSpace = document.querySelector<HTMLElement>(".header-space")!;
let headerHeight = header.offsetHeight;

const updateHeader = () =>
  header.classList.toggle("is-pinned", window.scrollY > headerHeight);

const measureHeader = () => {
  headerHeight = header.offsetHeight;
  headerSpace.style.height = `${headerHeight}px`;
  updateHeader();
};

new ResizeObserver(measureHeader).observe(header);
window.addEventListener("scroll", updateHeader, { passive: true });
measureHeader();

const form = document.querySelector<HTMLFormElement>("#intake");

if (form) {
  const get = <T extends HTMLElement>(selector: string) =>
    document.querySelector<T>(selector)!;
  const status = get<HTMLParagraphElement>("#form-status");
  const submit = get<HTMLButtonElement>("#submit");
  const business = get<HTMLLabelElement>("#business-field");
  const clientType = form.elements.namedItem("clientType") as HTMLSelectElement;
  const phone = form.elements.namedItem("phone") as HTMLInputElement;
  const preference = form.elements.namedItem(
    "contactPreference",
  ) as HTMLSelectElement;

  let sending = false;
  // Errors appear only after a submit attempt, then update as fields change.
  let attempted = false;
  const controls = () =>
    Array.from(
      form.querySelectorAll<
        HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement
      >("input, select, textarea"),
    ).filter((control) => control.willValidate);

  const problemWith = (
    control: HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement,
  ) => {
    if (control instanceof HTMLInputElement && control.type === "checkbox")
      return control.required && !control.checked
        ? "Check this box to continue."
        : "";
    if (control.required && control.value.trim() === "")
      return control instanceof HTMLSelectElement
        ? "Choose an option."
        : "Please fill in this field.";
    if (control.validity.typeMismatch && control.type === "email")
      return "Enter an email address, like name@example.com.";
    return control.validity.valid ? "" : control.validationMessage;
  };

  const showProblem = (
    control: HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement,
    message: string,
  ) => {
    const id = `${control.name}-error`;
    let error = document.getElementById(id);
    if (!message) {
      error?.remove();
      control.removeAttribute("aria-invalid");
      control.removeAttribute("aria-describedby");
      return;
    }
    if (!error) {
      error = document.createElement("span");
      error.id = id;
      error.className = "field-error";
      // Kept out of the label's name; aria-describedby still announces it.
      error.setAttribute("aria-hidden", "true");
      const label = control.closest("label")!;
      (control.type === "checkbox" ? label.lastElementChild! : label).append(
        error,
      );
    }
    error.textContent = message;
    control.setAttribute("aria-invalid", "true");
    control.setAttribute("aria-describedby", id);
  };

  const validate = () =>
    controls().filter((control) => {
      const message = problemWith(control);
      showProblem(control, message);
      return message !== "";
    });

  // A draft or delivery outcome owns the status line until the next submit;
  // otherwise it counts problems, and clears once they are fixed.
  let outcomeShown = false;
  let summarizing = false;
  const announce = (message: string) => {
    outcomeShown = true;
    summarizing = false;
    status.textContent = message;
  };
  const summarize = (problems: Element[]) => {
    if (outcomeShown || (!problems.length && !summarizing)) return;
    summarizing = problems.length > 0;
    const summary = !summarizing
      ? ""
      : problems.length === 1
        ? "Please check the highlighted field."
        : `Please check the ${problems.length} highlighted fields.`;
    // Rewriting the same text would make screen readers repeat it on every edit.
    if (status.textContent !== summary) status.textContent = summary;
  };

  const syncSubmit = () => {
    // Once the script runs, submit stays available so a person can always
    // ask what is missing.
    submit.disabled = sending;
    submit.setAttribute("aria-busy", String(sending));
  };

  const syncFields = () => {
    business.hidden = clientType.value !== "My small business";
    business.querySelector("input")!.disabled = business.hidden;
    if (business.hidden) showProblem(business.querySelector("input")!, "");
    phone.required = preference.value === "Phone";
    get("#phone-requirement").textContent = phone.required ? "*" : "(optional)";
    if (attempted) summarize(validate());
    syncSubmit();
  };

  form.addEventListener("input", syncFields);
  form.addEventListener("change", syncFields);
  // Reset fires before native controls return to their default values.
  form.addEventListener("reset", () => {
    attempted = false;
    controls().forEach((control) => showProblem(control, ""));
    summarize([]);
    queueMicrotask(syncFields);
  });
  const goal = new URLSearchParams(location.search).get("goal");
  form
    .querySelectorAll<HTMLInputElement>('[name="goals"]')
    .forEach((input) => (input.checked = input.value === goal));

  get("#delivery-note").textContent = FORMSPREE_ENDPOINT
    ? "Your inquiry will be sent to Matt through Formspree."
    : "This form prepares an email introduction. Review it, then send it from your email app.";
  if (FORMSPREE_ENDPOINT) submit.textContent = "Send my introduction";

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (sending) return;
    outcomeShown = false;
    attempted = true;
    syncFields();
    const problems = validate();
    summarize(problems);
    if (problems.length) {
      problems[0].focus();
      return;
    }

    const data = new FormData(form);
    // Formspree’s hidden honeypot catches automated submissions.
    if (data.get("_gotcha")) return;

    const draft = () => {
      const body = introduction(data);
      get<HTMLTextAreaElement>("#email-copy").value = body;
      get<HTMLAnchorElement>("#email-link").href =
        `mailto:madamou@afin-consulting.com?subject=${encodeURIComponent("Afin — a new introduction")}&body=${encodeURIComponent(body)}`;
      get("#email-fallback").hidden = false;
    };

    // Without a provider, prepare a draft without claiming delivery.
    if (!FORMSPREE_ENDPOINT) {
      draft();
      announce(
        "Your introduction is ready to review. It has not been sent yet.",
      );
      status.focus();
      return;
    }

    sending = true;
    syncSubmit();
    submit.textContent = "Sending…";
    announce("");

    try {
      await sendInquiry(FORMSPREE_ENDPOINT, data);
      // Clear answers only after the provider confirms delivery.
      form.reset();
      syncFields();
      get("#email-fallback").hidden = true;
      announce(
        "Thank you. Your inquiry was sent to Matt. He’ll follow up using your contact details.",
      );

      try {
        celebrate();
      } catch (error) {
        console.error("Confetti could not start", error);
      }
    } catch {
      announce(
        "We couldn’t confirm delivery. Your details are still here. Try again, or use the email draft below. If you already received confirmation, avoid sending twice.",
      );
      draft();
    } finally {
      sending = false;
      syncFields();
      submit.textContent = "Send my introduction";
      status.focus();
    }
  });

  // Enable submit only once the handler above is in place.
  window.addEventListener("pageshow", syncFields);
  syncFields();
}

document.querySelector("#back-to-top")?.addEventListener("click", () => {
  window.scrollTo({
    top: 0,
    behavior: matchMedia("(prefers-reduced-motion: reduce)").matches
      ? "instant"
      : "smooth",
  });
  document
    .querySelector<HTMLAnchorElement>(".logo")
    ?.focus({ preventScroll: true });
});

if (!("CSSViewTransitionRule" in window))
  document.documentElement.classList.add("page-enter");

let navigationReset: ReturnType<typeof setTimeout>;

const clearNavigation = () => {
  clearTimeout(navigationReset);
  document.documentElement.classList.remove("is-navigating");
};
// Restored pages can retain their outgoing state in the back-forward cache.
window.addEventListener("pageshow", clearNavigation);
document.addEventListener("click", (event) => {
  if (
    event.defaultPrevented ||
    event.button !== 0 ||
    event.metaKey ||
    event.ctrlKey ||
    event.shiftKey ||
    event.altKey ||
    matchMedia("(prefers-reduced-motion: reduce)").matches
  )
    return;

  const link = (event.target as Element).closest<HTMLAnchorElement>("a[href]");
  if (
    !link ||
    link.hasAttribute("download") ||
    (link.target && link.target !== "_self")
  )
    return;

  const url = new URL(link.href);
  if (
    url.origin !== location.origin ||
    (url.pathname === location.pathname && url.search === location.search)
  )
    return;

  document.documentElement.classList.add("is-navigating");
  clearTimeout(navigationReset);
  // An interrupted native navigation must not leave the page blurred.
  navigationReset = setTimeout(clearNavigation, 2000);
});
