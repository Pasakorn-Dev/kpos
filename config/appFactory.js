const path = require('path');
const express = require('express');
const favicon = require('serve-favicon');
const i18n = require('i18n');

const baseUrl = require('./baseUrl');
const { createSessionMiddleware } = require('./session');
const notFoundHandler = require('../middleware/notFoundMiddleware');
const { router: mainRouter } = require('../routes/mainRoutes');
const userRoutes = require('../routes/userRoutes');
const branchRoutes = require('../routes/branchRoutes');
const productRoutes = require('../routes/productRoutes');

function createApp() {
    const app = express();

    app.locals.baseUrl = baseUrl;
    app.use(favicon(path.join(__dirname, '..', 'public', 'favicon.ico')));

    app.set('view engine', 'ejs');
    app.set('views', path.join(__dirname, '..', 'views'));
    app.set('trust proxy', true);

    app.use(express.static(path.join(__dirname, '..', 'public')));
    app.use(baseUrl, express.static(path.join(__dirname, '..', 'public')));
    app.use(`${baseUrl}/public`, express.static(path.join(__dirname, '..', 'public')));

    app.use(express.urlencoded({ extended: true }));
    app.use(express.json());
    app.use(createSessionMiddleware());

    app.use((req, res, next) => {
        res.locals.user = req.session.user || null;
        next();
    });

    app.use((req, res, next) => {
        let normalizedPath = req.path.replace(baseUrl, '');
        if (normalizedPath === '') normalizedPath = '/';

        res.locals.currentPath = normalizedPath;
        next();
    });

    app.use((req, res, next) => {
        res.locals.session = req.session;
        next();
    });

    i18n.configure({
        locales: ['th', 'en'],
        directory: path.join(__dirname, '..', 'locales'),
        defaultLocale: 'th',
        objectNotation: true,
        autoReload: true,
    });

    app.use(i18n.init);

    app.use((req, res, next) => {
        const currentLang = (req.session && req.session.lang) ? req.session.lang : 'th';
        res.setLocale(currentLang);
        res.locals.currentLang = currentLang;
        next();
    });

    app.use('/', mainRouter);
    app.use(baseUrl || '/', mainRouter);

    const mountPath = baseUrl || '/';
    app.use(mountPath, userRoutes);
    app.use(mountPath, branchRoutes);
    app.use(mountPath, productRoutes);
    app.use(userRoutes);
    app.use(branchRoutes);
    app.use(productRoutes);
    app.use(notFoundHandler);

    return { app, appRouter: mainRouter, baseUrl };
}

module.exports = {
    createApp,
};
