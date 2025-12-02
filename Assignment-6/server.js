/********************************************************************************
*  WEB700 – Assignment 04 / 05 / 06
* 
*  I declare that this assignment is my own work in accordance with Seneca's
*  Academic Integrity Policy:
*  https://www.senecapolytechnic.ca/about/policies/academic-integrity-policy.html
* 
*  Name: Omar Mahran  Student ID: 176603231  Date: 08/11/2025
*
*  Published URL: 
*
********************************************************************************/

require('dotenv').config();

const express = require("express");
const path = require("path");

const app = express();
const PORT = process.env.PORT || 8080;

/* Lego data module */
const LegoData = require("./modules/legoSets");
const legoData = new LegoData();

// static
app.use(express.static(path.join(__dirname, "public")));

// form middleware (Assignment 5)
app.use(express.urlencoded({ extended: true }));

// EJS engine + views folder (Assignment 5 / Vercel-safe)
app.set("view engine", "ejs");
app.set("views", path.join(__dirname, "views"));

/* HOME */
app.get("/", (req, res) => {
  res.render("home");
});

/* ABOUT */
app.get("/about", (req, res) => {
  res.render("about");
});

/* ADD SET (form) */
app.get("/lego/addSet", async (req, res) => {
  try {
    const themes = await legoData.getAllThemes();
    res.render("addSet", { themes });
  } catch (err) {
    res.status(500).render("500", { message: err });
  }
});

/* PROCESS ADD SET */
app.post("/lego/addSet", async (req, res) => {
  try {
    await legoData.addSet(req.body);
    res.redirect("/lego/sets");
  } catch (err) {
    res.status(500).render("500", { message: err });
  }
});

/* COLLECTION (with optional ?theme=...) */
app.get("/lego/sets", async (req, res) => {
  try {
    let sets;

    if (req.query.theme) {
      sets = await legoData.getSetsByTheme(req.query.theme);
    } else {
      sets = await legoData.getAllSets();
    }

    res.render("sets", { sets });
  } catch (err) {
    res.status(500).render("500", { message: err });
  }
});

/* SINGLE SET DETAILS */
app.get("/lego/sets/:set_num", async (req, res) => {
  try {
    const set = await legoData.getSetByNum(req.params.set_num);
    res.render("set", { set });
  } catch (err) {
    res.status(404).render("404", { message: err });
  }
});

/* DELETE SET */
app.get("/lego/deleteSet/:set_num", async (req, res) => {
  try {
    await legoData.deleteSetByNum(req.params.set_num);
    res.redirect("/lego/sets");
  } catch (err) {
    res.status(404).render("404", { message: err });
  }
});

/* 404 last */
app.use((req, res) => {
  res
    .status(404)
    .render("404", {
      message: "I'm sorry, we're unable to find what you're looking for."
    });
});

/* START SERVER ONLY ONCE, AFTER DB INIT */
legoData.initialize()
  .then(() => {
    app.listen(PORT, () => {
      console.log(`Server listening on: http://localhost:${PORT}`);
    });
  })
  .catch(err => {
    console.log("Unable to start server:", err);
  });
