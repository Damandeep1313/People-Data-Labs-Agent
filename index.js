require("dotenv").config();
const express = require("express");
const axios = require("axios");
const app = express();

app.use(express.json());

app.post("/search", async (req, res) => {
  try {
    const {
      job_title,
      full_name,
      location_country,
      location_region,
      job_company_name,
      job_company_industry,
      size = 10, // default to 10 if not provided
    } = req.body;

    const PDL_API_KEY = req.headers["x-api-key"];
    if (!PDL_API_KEY) {
      return res.status(400).json({ error: "Missing API Key in headers" });
    }

    if (!job_title) {
      return res.status(400).json({ error: "job_title is required in the body" });
    }

    const mustQueries = [{ match: { job_title } }];

    if (full_name) mustQueries.push({ match: { full_name } });
    if (location_country) mustQueries.push({ match: { location_country } });
    if (location_region) mustQueries.push({ match: { location_region } });
    if (job_company_name) mustQueries.push({ match: { job_company_name } });
    if (job_company_industry) mustQueries.push({ match: { job_company_industry } });

    const query = {
      size,
      query: {
        bool: {
          must: mustQueries,
        },
      },
      _source: [
        "full_name",
        "linkedin_url",
        "github_url",
        "twitter_url",
        "work_email",
        "personal_emails",
        "phone_numbers",
        "mobile_phone",
        "job_title",
        "job_title_levels",
        "job_company_name",
        "job_company_linkedin_url",
        "job_company_size",
        "job_company_industry",
        "location_country",
        "location_region",
        "location_locality",
        "skills",
        "interests",
      ],
    };

    const response = await axios.post(
      "https://api.peopledatalabs.com/v5/person/search",
      query,
      {
        headers: {
          "Content-Type": "application/json",
          "X-API-Key": PDL_API_KEY,
        },
      }
    );

    console.log(`✅ Received ${response.data.data.length} results from PDL`);

    const filteredData = response.data.data.map((person) => ({
      full_name: person.full_name || null,
      linkedin_url: person.linkedin_url || null,
      github_url: person.github_url || null,
      twitter_url: person.twitter_url || null,
      work_email: person.work_email || null,
      personal_emails: person.personal_emails || [],
      phone_numbers: person.phone_numbers || [],
      mobile_phone: person.mobile_phone || null,
      job_title: person.job_title || null,
      job_title_levels: person.job_title_levels || [],
      job_company_name: person.job_company_name || null,
      job_company_linkedin_url: person.job_company_linkedin_url || null,
      job_company_size: person.job_company_size || null,
      job_company_industry: person.job_company_industry || null,
      location_country: person.location_country || null,
      location_region: person.location_region || null,
      location_city: person.location_locality || null,
      skills: person.skills?.slice(0, 10) || [],
      interests: person.interests?.slice(0, 5) || [],
    }));

    res.status(200).json({ results: filteredData });
  } catch (err) {
    console.error("🔥 Error fetching from PDL:", err?.response?.data || err.message);
    res.status(500).json({
      error: "PDL API failed",
      details: err?.response?.data || err.message,
    });
  }
});

app.listen(3000, () => {
  console.log("🚀 Server running on http://localhost:3000");
});
