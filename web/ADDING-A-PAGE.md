# Add another page

The current page is assembled in `src/app/App.tsx`. For a small second view,
React state can switch between views at the same URL.

## 1. Create a page component

Create `src/pages/About.tsx`:

```tsx
export default function About() {
    return (
        <section>
            <h1>About Goop</h1>
            <p>My first React application.</p>
        </section>
    );
}
```

A component is a function returning JSX: HTML-like markup inside TypeScript.
`.tsx` means TypeScript with JSX. Component names start with a capital letter.

## 2. Add a selected page

In `src/app/App.tsx`, import your component:

```tsx
import About from "../pages/About";
```

Inside `App`, alongside the existing state, add:

```tsx
const [page, setPage] = useState<"home" | "about">("home");
```

Keep the existing entrance state and effect. Immediately before the existing
`return (...)`, add:

```tsx
if (page === "about") {
    return (
        <main>
            <button onClick={() => setPage("home")}>Back home</button>
            <About />
        </main>
    );
}
```

Add a button inside the existing home `<main>`, keeping its `data-intro-stage`,
`Wings`, and textbox markup:

```tsx
<button onClick={() => setPage("about")}>About</button>
```

State remembers which view to show. `setPage` changes it and React updates the
screen. All hooks stay above the conditional return, so they run in the same order.
Returning home retains the entrance stage already reached.

## 3. Try it

Run `npm run dev` from `web/` and click About, then Back home. Save edits to update
the browser. Run `npm run build` to check TypeScript and the production build.

This example uses the same URL for both views. Refresh resets to Home, and browser
Back/Forward does not switch the views. When you need bookmarkable URLs such as
`/about`, introduce routing while keeping page components in `src/pages/`.
