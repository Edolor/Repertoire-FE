import { createServer } from "node:http";

// Stands in for the backend during the smoke run, so a slow or unreachable
// API cannot fail a test about the site. Same shape as the real GET /about/.
const about = {
  experiences: [
    {
      type: "work",
      start_date: "2024-01-01",
      end_date: null,
      institution: "Smoke Test Company",
      location: "Toronto, Canada",
      about: "Software Engineer",
    },
  ],
  education: [
    {
      type: "education",
      start_date: "2019-09-01",
      end_date: "2023-06-01",
      institution: "Smoke Test University",
      location: "Oshawa, Canada",
      about: "BSc Computer Science",
    },
  ],
  awards: [],
  certifications: [],
};

createServer((req, res) => {
  const found = req.method === "GET" && req.url === "/about/";
  res.writeHead(found ? 200 : 404, {
    "content-type": "application/json",
    "access-control-allow-origin": "*",
  });
  res.end(JSON.stringify(found ? about : { detail: "Not found." }));
}).listen(3199);
