import { isComicModeActive } from './comic-settings.js';
import { getReaderFeatureStyleText } from './original-reader-source.js';
import { ensureStyleTag } from './reader-dom-utils.js';
import { isUnderwaterScene } from './typewriter-underwater.js';

const injectedByDoc = new WeakMap();

export function ensureReaderFeatureStyle(doc, group) {
    if (!doc || !doc.head || !group) return false;
    const styleId = `igs-style-${group}`;
    let loaded = injectedByDoc.get(doc);
    if (loaded && loaded.has(group) && doc.getElementById?.(styleId)) return false;
    const text = getReaderFeatureStyleText(group);
    if (!text) return false;
    ensureStyleTag(doc, styleId, text);
    if (!loaded) {
        loaded = new Set();
        injectedByDoc.set(doc, loaded);
    }
    loaded.add(group);
    return true;
}

export function syncReaderFeatureStyles(doc, snapshot, current = null) {
    if (!doc || !doc.head || !snapshot) return;
    const rs = snapshot.readerSettings || {};
    const content = snapshot.content || {};
    const fx = content.fx || {};

    if (
        rs.dailyFx?.enabled === true
        || (Array.isArray(fx.daily) && fx.daily.length > 0)
        || (Array.isArray(fx.promiseDue) && fx.promiseDue.length > 0)
        || isUnderwaterScene(content, rs)
    ) {
        ensureReaderFeatureStyle(doc, 'daily-fx');
    }

    if (
        rs.battleFx?.enabled === true
        || rs.combatExpansion?.enabled === true
        || rs.fxTags?.enabled === true
        || Boolean(
            fx.battle
            || fx.battleOver
            || (Array.isArray(fx.hits) && fx.hits.length)
            || fx.growth
            || fx.checks
            || (Array.isArray(fx.clashes) && fx.clashes.length)
            || fx.result
        )
    ) {
        ensureReaderFeatureStyle(doc, 'combat-fx');
    }

    if (
        rs.liveFx?.enabled === true
        || rs.audienceFx?.enabled === true
        || rs.innerFx?.enabled === true
        || rs.feedFx?.enabled === true
        || rs.fxTags?.enabled === true
        || Boolean(
            fx.live
            || (Array.isArray(fx.dms) && fx.dms.length)
            || (Array.isArray(fx.danmaku) && fx.danmaku.length)
            || (Array.isArray(fx.feeds) && fx.feeds.length)
            || fx.storm
            || (Array.isArray(fx.deliveries) && fx.deliveries.length)
            || (Array.isArray(fx.notify) && fx.notify.length)
            || fx.call
            || fx.sms
        )
    ) {
        ensureReaderFeatureStyle(doc, 'danmaku-feed');
    }

    if (rs.logReader?.on === true || Boolean(current?.logBase && !current.commBase && !current.forumBase && !current.chatBase)) {
        ensureReaderFeatureStyle(doc, 'log-reader');
    }
    if (rs.chatReader?.on === true || Boolean(current?.chatBase)) {
        ensureReaderFeatureStyle(doc, 'chat-reader');
    }
    if (rs.forumReader?.on === true || Boolean(current?.forumBase)) {
        ensureReaderFeatureStyle(doc, 'forum-reader');
    }
    if (rs.commReader?.on === true || Boolean(current?.commBase)) {
        ensureReaderFeatureStyle(doc, 'comm-reader');
    }
    if (rs.comicMode?.enabled === true || isComicModeActive(rs)) {
        ensureReaderFeatureStyle(doc, 'comic');
    }

    if (rs.origin?.enabled === true) {
        ensureReaderFeatureStyle(doc, 'panels');
    }

    if (
        rs.romanceFx?.enabled === true
        || rs.metaFx?.enabled === true
        || content.sceneNsfw === true
        || Boolean(content.nsfwCgPortrait)
        || Boolean(fx.romance || fx.intimate || fx.dream)
    ) {
        ensureReaderFeatureStyle(doc, 'romance');
    }

    if (
        rs.weatherFx?.enabled === true
        || rs.mangaBack?.enabled === true
        || rs.crowdFx?.enabled === true
        || rs.innerDemon?.enabled === true
        || Boolean(fx.innerDemon)
    ) {
        ensureReaderFeatureStyle(doc, 'weather-crowd');
    }
}
