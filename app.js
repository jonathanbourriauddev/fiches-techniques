// --- INITIALISATION ---
let catalog = JSON.parse(localStorage.getItem('culinary_catalog')) || [];
let recipes = JSON.parse(localStorage.getItem('culinary_recipes')) || [];
let currentRecipe = { name: '', portions: 10, ingredients: [] };
let editingIndex = null;

const conv = { 'g': 0.001, 'kg': 1, 'ml': 0.001, 'cl': 0.01, 'L': 1, 'pièce': 1 };

function enterApp() {
    document.body.classList.add('app-ready');
}

// --- CATALOGUE ---
function addToCatalog() {
    const n = document.getElementById('cat-nom');
    const p = document.getElementById('cat-prix');
    const u = document.getElementById('cat-unite');
    
    if (!n.value || isNaN(parseFloat(p.value))) return;

    catalog.push({ 
        id: Date.now(), 
        name: n.value, 
        price: parseFloat(p.value), 
        unit: u.value 
    });
    
    n.value = ''; p.value = '';
    saveData();
    renderAll();
}

function renderAll() {
    const s = document.getElementById('cat-search').value.toLowerCase();
    
    // Sidebar Catalogue
    document.getElementById('catalog-body').innerHTML = catalog
        .filter(i => i.name.toLowerCase().includes(s))
        .map(i => `<tr><td>${i.name}</td><td>${i.price}€</td><td><button onclick="delCat(${i.id})" style="color:red;background:none">&times;</button></td></tr>`).join('');

    // Sidebar Recettes
    document.getElementById('recipe-list').innerHTML = recipes
        .map((r, idx) => `<li onclick="loadRecipe(${idx})">${r.name || 'Fiche sans nom'}</li>`).join('');

    // MISE À JOUR DATALIST (Barre de recherche ingredients)
    const datalist = document.getElementById('ing-datalist');
    datalist.innerHTML = catalog.map(i => `<option value="${i.name}">`).join('');
}

// --- GESTION FICHE ---
function addIngredientToRecipe() {
    const searchInput = document.getElementById('ing-search-input');
    const q = parseFloat(document.getElementById('ing-qty').value);
    const u = document.getElementById('ing-unit').value;
    
    // Recherche de l'item par nom exact suite à la saisie
    const item = catalog.find(i => i.name.toLowerCase() === searchInput.value.toLowerCase());
    
    if (!item) return alert("Cet ingrédient n'existe pas dans le catalogue.");
    if (isNaN(q)) return alert("Veuillez saisir une quantité.");
    
    currentRecipe.ingredients.push({ 
        name: item.name, 
        qty: q, 
        unit: u, 
        price: item.price 
    });

    // Reset des champs
    searchInput.value = '';
    document.getElementById('ing-qty').value = '';
    renderTable();
}

function renderTable() {
    let t = 0;
    const body = document.getElementById('recipe-ing-body');
    
    body.innerHTML = currentRecipe.ingredients.map((ing, idx) => {
        const cost = (ing.qty * (conv[ing.unit] || 1)) * ing.price;
        t += cost;
        return `<tr>
            <td>${ing.name}</td>
            <td>${ing.qty}${ing.unit}</td>
            <td>${ing.price}€</td>
            <td>${cost.toFixed(2)}€</td>
            <td class="no-print"><button onclick="remIng(${idx})" style="background:none">❌</button></td>
        </tr>`;
    }).join('');
    
    const p = parseFloat(document.getElementById('recipe-portions').value) || 1;
    document.getElementById('total-price').innerText = t.toFixed(2) + " €";
    document.getElementById('portion-price').innerText = (t / p).toFixed(2) + " €";
}

function saveCurrentRecipe() {
    currentRecipe.name = document.getElementById('recipe-name').value;
    currentRecipe.portions = document.getElementById('recipe-portions').value;
    
    if (!currentRecipe.name) return alert("Veuillez donner un nom à la recette");

    if (editingIndex !== null) recipes[editingIndex] = JSON.parse(JSON.stringify(currentRecipe));
    else recipes.push(JSON.parse(JSON.stringify(currentRecipe)));
    
    saveData();
    renderAll();
    alert("Recette enregistrée !");
}

function loadRecipe(idx) {
    editingIndex = idx;
    currentRecipe = JSON.parse(JSON.stringify(recipes[idx]));
    document.getElementById('recipe-name').value = currentRecipe.name;
    document.getElementById('recipe-portions').value = currentRecipe.portions;
    renderTable();
}

function createNewRecipe() {
    editingIndex = null;
    currentRecipe = { name: '', portions: 10, ingredients: [] };
    document.getElementById('recipe-name').value = '';
    document.getElementById('recipe-portions').value = 10;
    renderTable();
}

// --- PERSISTENCE ---
function saveData() {
    localStorage.setItem('culinary_catalog', JSON.stringify(catalog));
    localStorage.setItem('culinary_recipes', JSON.stringify(recipes));
}

function delCat(id) {
    if(confirm("Supprimer l'article ?")) {
        catalog = catalog.filter(i => i.id !== id);
        saveData(); renderAll();
    }
}

function remIng(idx) {
    currentRecipe.ingredients.splice(idx, 1);
    renderTable();
}

// --- IMPORTS/EXPORTS ---
function exportFullBackup() {
    const blob = new Blob([JSON.stringify({ catalog, recipes }, null, 2)], { type: 'application/json' });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `Cuisine_Backup_${new Date().toLocaleDateString()}.json`;
    a.click();
}

function importFullBackup(e) {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
        try {
            const d = JSON.parse(event.target.result);
            if (d.catalog && d.recipes) {
                catalog = d.catalog; recipes = d.recipes;
                saveData(); renderAll(); alert("Données restaurées !");
            }
        } catch(err) { alert("Fichier invalide."); }
    };
    reader.readAsText(file);
}

function exportToCSV() {
    let csv = "\uFEFFRecette;Ingredient;Quantité;Unité;Prix;Total\n";
    recipes.forEach(r => r.ingredients.forEach(i => {
        const lineTotal = (i.qty * conv[i.unit] * i.price);
        csv += `${r.name};${i.name};${i.qty};${i.unit};${i.price};${lineTotal.toFixed(2)}\n`;
    }));
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
    a.download = "MaCuisine_Export.csv";
    a.click();
}

document.getElementById('cat-search').addEventListener('input', renderAll);

// Lancement initial
renderAll();