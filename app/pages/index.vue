<script setup>
import { formatDate, isoDate, published } from "~/utils";

const { data: posts } = await useAsyncData("home-posts", () =>
  published(queryCollection("posts"))
    .select("path", "title", "description", "publishDate")
    .order("publishDate", "DESC")
    .limit(5)
    .all(),
);

const monthYear = (date) =>
  formatDate(date, { month: "short", year: "numeric" });

const config = useRuntimeConfig();

useHead({
  script: [
    {
      type: "application/ld+json",
      innerHTML: JSON.stringify({
        "@context": "https://schema.org",
        "@type": "WebSite",
        name: "outwest.dev",
        url: config.public.siteUrl,
        author: {
          "@type": "Person",
          name: "Jared West",
          jobTitle: "Lead Front-End Engineer",
          url: `${config.public.siteUrl}/about`,
          sameAs: [
            "https://github.com/utroda",
            "https://www.linkedin.com/in/jared-west-b95264a4/",
            "https://dribbble.com/utroda",
          ],
        },
      }),
    },
  ],
});

useSeoMeta({
  description:
    "Jared West writes about Vue architecture, front-end performance and the trade-offs behind the decisions.",
});
</script>

<template>
  <div class="ow-page">
    <SiteHeader />

    <main>
      <section class="intro">
        <h1>
          I design front-end systems that stay fast, accessible and easy to
          change as teams and products grow.
        </h1>
        <p class="lede">
          Lead front-end engineer at Wild Alaskan Company. I write about Vue
          architecture, performance and the trade-offs behind the decisions.
        </p>
      </section>

      <!-- SSR-safe: all canvas work happens in onMounted. -->
      <FluidCanvas />

      <section class="about" aria-labelledby="about-heading">
        <h2 id="about-heading">About me</h2>
        <p>
          Hey! I'm Jared. I started out as a designer and have been building for
          the web since 2008, including work on apps used by companies like Nike
          and Netflix. I live in Ellensburg, Washington.
        </p>
        <NuxtLink to="/about" class="all">More about me →</NuxtLink>
      </section>

      <section class="writing" aria-labelledby="writing-heading">
        <h2 id="writing-heading">Writing</h2>
        <ul>
          <li v-for="post in posts" :key="post.path">
            <NuxtLink :to="post.path">
              <span class="title">{{ post.title }}</span>
              <time :datetime="isoDate(post.publishDate)">{{
                monthYear(post.publishDate)
              }}</time>
              <span v-if="post.description" class="desc">{{
                post.description
              }}</span>
            </NuxtLink>
          </li>
        </ul>
        <NuxtLink to="/writing" class="all">All writing →</NuxtLink>
      </section>
    </main>

    <SiteFooter />
  </div>
</template>

<style scoped>
.intro {
  padding-top: 40px;
}
h1 {
  margin: 0;
  font: 500 clamp(30px, 5.5vw, 40px) / 1.18 var(--ow-font-display);
  letter-spacing: -0.025em;
}
.lede {
  margin: 24px 0 0;
  max-width: 560px;
  font-size: 17px;
  color: var(--ow-muted);
}

.about,
.writing {
  padding-top: 80px;
}
.about p {
  margin: 18px 0 0;
  max-width: 560px;
  font-size: 17px;
}
h2 {
  margin: 0 0 8px;
  font: 400 13px var(--ow-font-mono);
  letter-spacing: 0.06em;
  text-transform: uppercase;
  color: var(--ow-muted);
}
li a {
  display: flex;
  flex-wrap: wrap;
  gap: 4px 24px;
  align-items: baseline;
  justify-content: space-between;
  padding: 18px 0;
  border-bottom: 1px solid var(--ow-line);
  color: var(--ow-ink);
  text-decoration: none;
}
.title {
  flex: 999 1 360px;
  min-width: 0;
  font-size: 17px;
  font-weight: 500;
}
li a:hover .title {
  color: var(--ow-accent);
  text-decoration: underline;
  text-underline-offset: 4px;
}
time {
  font: 13px var(--ow-font-mono);
  color: var(--ow-muted);
}
.desc {
  flex-basis: 100%;
  font-size: 15px;
  color: var(--ow-muted);
}
.all {
  display: inline-block;
  margin-top: 20px;
  padding: 10px 0;
  font-size: 15px;
  text-decoration: none;
}
</style>
