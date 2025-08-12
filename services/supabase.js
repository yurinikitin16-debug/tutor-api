const axios = require('axios');
const { supabaseUrl, headers } = require('../config/supabase');

async function get(path, params = '') {
    return axios.get(`${supabaseUrl}/rest/v1/${path}${params}`, { headers });
}

async function post(path, payload) {
    return axios.post(
        `${supabaseUrl}/rest/v1/${path}`,
        Array.isArray(payload) ? payload : [payload],
        { headers: { ...headers, Prefer: 'return=representation' } }
    );
}

async function patch(path, filter, data) {
    return axios.patch(
        `${supabaseUrl}/rest/v1/${path}?${filter}`,
        data,
        { headers: { ...headers, Prefer: 'return=representation' } }
    );
}

// services/supabase.js
/**
 * Upsert (insert or update on conflict) для PostgREST.
 * @param {string} path - назва таблиці
 * @param {object|object[]} rows - рядок або масив рядків
 * @param {string|string[]} onConflict - стовпці унікального ключа
 */
async function upsert(path, rows, onConflict) {
    const on_conflict = Array.isArray(onConflict) ? onConflict.join(',') : onConflict;
    return axios.post(
        `${supabaseUrl}/rest/v1/${path}?on_conflict=${encodeURIComponent(on_conflict)}`,
        Array.isArray(rows) ? rows : [rows],
        { headers: { ...headers, Prefer: 'return=representation,resolution=merge-duplicates' } }
    );
}

async function remove(path, filter) {
    return axios.delete(`${supabaseUrl}/rest/v1/${path}?${filter}`, { headers });
}

module.exports = { get, post, patch, remove, upsert };

