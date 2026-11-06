import { beforeAll, afterAll, test, beforeEach, assert } from "vitest";
import {
  doc,
  getDoc,
  updateDoc,
  setDoc,
  deleteDoc,
  Timestamp,
  writeBatch,
  serverTimestamp
} from "firebase/firestore";
import { assertFails, assertSucceeds, initializeTestEnvironment, RulesTestEnvironment} from "@firebase/rules-unit-testing";
// @ts-ignore Node.js type definitions are not configured in this project.
import { readFileSync } from "fs";
//Lettura delle rules dal file 
const rules = readFileSync("firestore.rules", "utf8");
let testEnv!:RulesTestEnvironment;

beforeAll(async ()=>{ //Inizializza l'ambiente di test
  testEnv = await initializeTestEnvironment({
  projectId:"rule-test",
  firestore:{rules},
  });
});

afterAll(async()=>{ //Cleanup dell'ambiente
  await testEnv?.cleanup();
});

beforeEach(async ()=>{ //Prima di ogni test pulisce i dati su firestore e crea un seed noto 
  await testEnv.clearFirestore();
  await testEnv.withSecurityRulesDisabled(async (context)=>{
  //Crea un utente di prova, gruppo di prova e joinCode di prova
  const db = context.firestore();
  await setDoc(doc(db, "users", "valeria"), { //Utente che deve entrare in un gruppo
    name:"tata",
	  groupId:null,
	  createdAt: Timestamp.now()
  })  
  await setDoc(doc(db, "groups", "test-1234"), { //Gruppo in cui l'utente deve entrare 
    name: "testGroup",
    createdBy: "admin",
	  createdAt: Timestamp.now(),
  }); 

  await setDoc(doc(db, "users", "gio"), { //Utente già nel gruppo
    name: "Giovanni", 
    groupId: "test-1234", 
    createdAt: serverTimestamp()
  });

  await setDoc(doc(db, "groups/test-1234/pantry", "pomodori"), { //Crea un oggetto nella sottocollezione del gruppo
    qty: 10
  });
  await setDoc(doc(db, "catalog", "1"), {name:"pasta", unit:"kg"}); //Crea un oggetto nel catalogo
  await setDoc(doc(db, "groups/test-1234/recipes", "001"), {name:"ricetta-test", ingredients:[{ingredientId:"10", qty:10}], archived:false});
  await setDoc(doc(db, "groups/test-1234/meals", "p-meal"), {status:'planned', recipeId:"001"}); 
  await setDoc(doc(db, "groups/test-1234/meals", "c-meal"), {status:'confirmed', recipeId:"001", consumed:[{ingredientId:"120", qty:8, confirmedBy:"admin", confiemrdAt:Timestamp.now()}]})
  await setDoc(doc(db, "groups/test-1234/ingredients", "test"), {name:"pasta", unit:"g", category:"dispensa", typicalPack:500, archived:false})

  await setDoc(doc(db, "groups/test-1234/shoppingLists/open"), {listId:'nc', status:'open', createdBy:'admin', createdAt:Timestamp.now(), completedBy:'admin', completedAt:Timestamp.now()})
  await setDoc(doc(db, "groups/test-1234/shoppingLists/confirmed"), {listId:'confirmed', status:'confirmed', createdBy:'admin', createdAt:Timestamp.now(), completedBy:'admin', completedAt:Timestamp.now()})
  await setDoc(doc(db, "groups/test-1234/shoppingLists/open/items/item-1"), {itemId:'sample', qty:10, checked:false})
  await setDoc(doc(db, "groups/test-1234/shoppingLists/confirmed/items/item-1"), {itemId:'sample', qty:10, checked:true})
});
});
//------------------------------TEST SU GRUPPI
test("Entra in un gruppo esistente", async ()=>{
  const dbUtente = testEnv.authenticatedContext("valeria").firestore();
  const ref = doc(dbUtente, "users", "valeria");
  await assertSucceeds(updateDoc(ref,{groupId:"test-1234"}));
});
test("Fallisce con gruppo inesistente", async ()=> {
  const dbUtente = testEnv.authenticatedContext("valeria").firestore(); 
  const ref = doc(dbUtente, "users", "valeria");
  await assertFails(updateDoc(ref, {groupId:"void-group"}))
});
test("Crea gruppo e ci entra in batch", async()=>{
  const dbUtente = testEnv.authenticatedContext("valeria").firestore();
  const batch = writeBatch(dbUtente);
  batch.set(doc(dbUtente, "groups", "new-group"), {
    name: "New",
    createdBy:"valeria",
    createdAt: serverTimestamp(),
  });
  batch.update(doc(dbUtente, "users", "valeria"), {groupId:"new-group"});
  await assertSucceeds(batch.commit());
});
test("Non può creare un gruppo senza aggiornare il proprio", async ()=> {
  const dBUtente = testEnv.authenticatedContext("valeria").firestore();
  await assertFails(setDoc(doc(dBUtente, "groups", "wrong"), {
    name: "non-existing",
    createdBy: "valeria",
    createdAt: serverTimestamp()
  }));
});
test("Update di più di un campo di UserDoc alla creazione", async ()=> {
  const dbUtente = testEnv.authenticatedContext("valeria").firestore();
  await assertFails(setDoc(doc(dbUtente, "users", "valeria"), {groupId: "new-group", name:"newname"}));
});
test("Non può creare gruppo con nome vuoto", async ()=>{
  const dbUtente = testEnv.authenticatedContext("valeria").firestore();
  const batch = writeBatch(dbUtente);
  batch.set(doc(dbUtente, "groups", "name-test"), {
    name: "",
    createdBy:"valeria",
    createdAt: serverTimestamp(),
  });
  batch.update(doc(dbUtente, "users", "valeria"), {groupId:"name-test"});
  await assertFails(batch.commit());
});

test("Non può settare il proprio groupId ad un path", async ()=> {
  const dbUtente = testEnv.authenticatedContext("valeria").firestore();
  await assertFails(updateDoc(doc(dbUtente, "users", "valeria"), {groupId: "test-1234/pantry/pomodori"}))
});
test("Può settare il proprio groupId ad un nome giusto", async ()=> {
  const dbUtente = testEnv.authenticatedContext("valeria").firestore();
  await assertSucceeds(updateDoc(doc(dbUtente, "users", "valeria"), {groupId: "test-1234"}))
});

//---------------------------------------TEST SU DOCUMENTI DEL GRUPPO
test("Un membro legge il documento del suo gruppo", async ()=>{
  const dbUtente = testEnv.authenticatedContext("gio").firestore();
  await assertSucceeds(getDoc(doc(dbUtente, "groups", "test-1234")));
});
test("Un membro legge da una sottocollezione del suo gruppo", async ()=>{
  const dbUtente = testEnv.authenticatedContext("gio").firestore();
  await assertSucceeds(getDoc(doc(dbUtente, "groups/test-1234/pantry", "pomodori")));
});
test("Un membro scrive in una sottocollezione del suo gruppo", async ()=>{
  const dbUtente = testEnv.authenticatedContext("gio").firestore();
  await assertSucceeds(updateDoc(doc(dbUtente, "groups/test-1234/pantry", "pomodori"), {qty:9}));
});
test("Un membro non può cancellare il documento del proprio gruppo", async ()=>{
  const dbUtente = testEnv.authenticatedContext("gio").firestore();
  await assertFails(deleteDoc(doc(dbUtente, "groups", "test-1234")));
});
test("Un membro non può cambiare createdBy del suo gruppo", async ()=>{
  const dbUtente = testEnv.authenticatedContext("gio").firestore();
  await assertFails(updateDoc(doc(dbUtente, "groups", "test-1234"), {createdBy: "gio"}));
});
test("Un non membro non può leggere documenti di un gruppo", async ()=>{
  const dbUtente = testEnv.authenticatedContext("valeria").firestore();
  await assertFails(getDoc(doc(dbUtente, "groups", "test-1234")));
});
test("Un utente non autenticato non legge i documenti di un gruppo", async ()=> {
  const dbUtente = testEnv.unauthenticatedContext().firestore();
  await assertFails(getDoc(doc(dbUtente, "groups", "test-1234")));
});
//------------------------------------TEST SU CATALOGO DEGLI ITEM 
test("Un utente autenticato può leggere il catalogo", async ()=>{
  const dbUtente = testEnv.authenticatedContext("gio").firestore();
  await assertSucceeds(getDoc(doc(dbUtente, "catalog", "1")))
}); 
test("Un utente autenticato non può modificare il catalogo", async ()=>{
  const dbUtente = testEnv.authenticatedContext("gio").firestore();
  await assertFails(setDoc(doc(dbUtente, "catalog", "2"), {name:"formaggio", unit:"kg"}))
}); 
test("Un utente autenticato non può aggiornare un documento del catalogo", async ()=>{
  const dbUtente = testEnv.authenticatedContext("gio").firestore();
  await assertFails(updateDoc(doc(dbUtente, "catalog", "1"), {name:"formaggio"}))
}); 
test("Un utente autenticato non può cancellare un documento del catalogo", async ()=>{
  const dbUtente = testEnv.authenticatedContext("gio").firestore();
  await assertFails(deleteDoc(doc(dbUtente, "catalog", "1")))
}); 
test("Un utente non autenticato non può leggere il catalogo", async ()=>{
  const dbUtente = testEnv.unauthenticatedContext().firestore(); 
  await assertFails(getDoc(doc(dbUtente, "catalog", "1")));
}); 
test("Un utente non autenticato non può scrivere il catalogo", async ()=>{
  const dbUtente = testEnv.unauthenticatedContext().firestore(); 
  await assertFails(setDoc(doc(dbUtente, "catalog", "2"), {name: "formaggio", unit:"kg"}));
});
test("Un utente non autenticato non può cancellare dal catalogo", async ()=>{
  const dbUtente = testEnv.unauthenticatedContext().firestore(); 
  await assertFails(deleteDoc(doc(dbUtente, "catalog", "1")));
});
//------------------------------------TEST SU CATALOGO PRIVATO DEL GRUPPO
test("Un membro può creare item con qty e threshold validi", async ()=>{
  const dbUtente = testEnv.authenticatedContext("gio").firestore(); 
  await assertSucceeds(setDoc(doc(dbUtente, "groups/test-1234/pantry", "001"), {qty:10, minThreshold:1}));
})
test("Un membro può creare item senza minThreshold", async ()=>{
  const dbUtente = testEnv.authenticatedContext("gio").firestore(); 
  await assertSucceeds(setDoc(doc(dbUtente, "groups/test-1234/pantry", "001"), {qty:10}));
}); 
test("Un membro non può creare item con minThreshold negativa", async ()=>{
  const dbUtente = testEnv.authenticatedContext("gio").firestore(); 
  await assertFails(setDoc(doc(dbUtente, "groups/test-1234/pantry", "001"), {qty:10, minThreshold:-5}));
}); 
test("Un membro non può creare item con minThreshold stringa", async ()=>{
  const dbUtente = testEnv.authenticatedContext("gio").firestore(); 
  await assertFails(setDoc(doc(dbUtente, "groups/test-1234/pantry", "001"), {qty:10, minThreshold:"prova"}));
}); 
//------------------------------------TEST SU RICETTE DEL GRUPPO
test("Un membro può creare una ricetta valida", async ()=>{
  const dbUtente = testEnv.authenticatedContext("gio").firestore();
  const ingredients = [{ingredientId:"01", qty:90}, {ingredientId:"02", qty:8}];
  await assertSucceeds(setDoc(doc(dbUtente, "groups/test-1234/recipes", "001"), {name:"ricetta-test", ingredients, archived:false}));
}); 
test("Un membro può aggiornare archived", async ()=>{
  const dbUtente = testEnv.authenticatedContext("gio").firestore();
  await assertSucceeds(updateDoc(doc(dbUtente, "groups/test-1234/recipes", "001"), {archived:true}));
}); 
test("Un non membro NON può calcellare una ricetta in un gruppo", async ()=>{
  const dbUtente = testEnv.authenticatedContext("valeria").firestore();
  await assertFails(deleteDoc(doc(dbUtente, "groups/test-1234/recipes", "001")));
}); 
test("Un non membro NON può creare una ricetta in un gruppo", async ()=>{
  const dbUtente = testEnv.authenticatedContext("valeria").firestore();
  const ingredients = [{ingredientId:"01", qty:90}, {ingredientId:"02", qty:8}];
  await assertFails(setDoc(doc(dbUtente, "groups/test-1234/recipes", "001"), {name:"ricetta-test", ingredients, archived:false}));
}); 
test("Un membro NON può creare una ricetta senza archived", async ()=>{
  const dbUtente = testEnv.authenticatedContext("gio").firestore();
  const ingredients = [{ingredientId:"01", qty:90}, {ingredientId:"02", qty:8}];
  await assertFails(setDoc(doc(dbUtente, "groups/test-1234/recipes", "001"), {name:"ricetta-test", ingredients}));
}); 
test("Un membro NON può creare una ricetta con archived non bool", async ()=>{
  const dbUtente = testEnv.authenticatedContext("gio").firestore();
  const ingredients = [{ingredientId:"01", qty:90}, {ingredientId:"02", qty:8}];
  await assertFails(setDoc(doc(dbUtente, "groups/test-1234/recipes", "001"), {name:"ricetta-test", ingredients, archived:"si"}));
}); 
test("Un membro NON può creare una ricetta con ingredients vuota", async ()=>{
  const dbUtente = testEnv.authenticatedContext("gio").firestore();
  await assertFails(setDoc(doc(dbUtente, "groups/test-1234/recipes", "001"), {name:"ricetta-test", ingredients:[], archived:false}));
}); 
test("Un membro NON può creare una ricetta con nome di soli spazi", async ()=>{
  const dbUtente = testEnv.authenticatedContext("gio").firestore();
  const ingredients = [{ingredientId:"01", qty:90}, {ingredientId:"02", qty:8}];
  await assertFails(setDoc(doc(dbUtente, "groups/test-1234/recipes", "001"), {name:"   \t\n", ingredients, archived:false}));
}); 
test("Un membro NON può creare una ricetta con ingredients non lista", async ()=>{
  const dbUtente = testEnv.authenticatedContext("gio").firestore();
  await assertFails(setDoc(doc(dbUtente, "groups/test-1234/recipes", "001"), {name:"ricetta-test", ingredients:"love", archived:false}));
}); 
test("Un membro NON può creare una ricetta con campi extra", async ()=>{
  const dbUtente = testEnv.authenticatedContext("gio").firestore();
  const ingredients = [{ingredientId:"01", qty:90}, {ingredientId:"02", qty:8}];
  await assertFails(setDoc(doc(dbUtente, "groups/test-1234/recipes", "001"), {name:"ricetta-test", ingredients, special:"no", archived:false}));
}); 
//------------------------------------TEST SU PASTI PROGRAMMATI
test("Un membro può creare un pasto ben formato", async ()=> {
  const dbUtente = testEnv.authenticatedContext("gio").firestore();
  await assertSucceeds(setDoc(doc(dbUtente, "groups/test-1234/meals", "meal-test"), {recipeId:"001", status:"planned"}));
}); 
test("Un membro non può creare un pasto senza il campo status", async ()=> {
  const dbUtente = testEnv.authenticatedContext("gio").firestore();
  await assertFails(setDoc(doc(dbUtente, "groups/test-1234/meals", "meal-test"), {recipeId:"001"}));
}); 
test("Un membro non può creare con pasto con status confirmed",async ()=> {
  const dbUtente = testEnv.authenticatedContext("gio").firestore();
  await assertFails(setDoc(doc(dbUtente, "groups/test-1234/meals", "meal-test"), {recipeId:"001", status:"confirmed"}));
}); 
test("Un membro non può creare con pasto con attributi extra",async ()=> {
  const dbUtente = testEnv.authenticatedContext("gio").firestore();
  await assertFails(setDoc(doc(dbUtente, "groups/test-1234/meals", "meal-test"), {recipeId:"001", status:"planned", confirmedBy:"gio"}));
}); 

test("Un membro può aggiornare recipeId di un pasto planned", async ()=> {
  const dbUtente = testEnv.authenticatedContext("gio").firestore();
  await assertSucceeds(updateDoc(doc(dbUtente, "groups/test-1234/meals", "p-meal"), {recipeId:"002"}));
}); 
test("Un membro non può aggiornare recipeId in un numero", async ()=> {
  const dbUtente = testEnv.authenticatedContext("gio").firestore();
  await assertFails(updateDoc(doc(dbUtente, "groups/test-1234/meals", "p-meal"), {recipeId:2}));
}); 
test("Un membro non può aggiornare un pasto confirmed", async ()=> {
  const dbUtente = testEnv.authenticatedContext("gio").firestore();
  await assertFails(updateDoc(doc(dbUtente, "groups/test-1234/meals", "c-meal"), {recipeId:"002"}));
}); 
test("Un membro può confermare con consumed valido", async ()=>{
  const dbUtente = testEnv.authenticatedContext("gio").firestore(); 
  await assertSucceeds(updateDoc(doc(dbUtente, "groups/test-1234/meals", "p-meal"), {status:"confirmed", consumed:[{ingredientId:"001", qty:90}],confirmedBy:"gio", confirmedAt:serverTimestamp()}))
});
test("Un membro non può confermare con consumed vuoto",async ()=>{
  const dbUtente = testEnv.authenticatedContext("gio").firestore(); 
  await assertFails(updateDoc(doc(dbUtente, "groups/test-1234/meals", "p-meal"), {status:"confirmed", consumed:[],confirmedBy:"gio", confirmedAt:serverTimestamp()}))
});
test("Un membro non può confermare un pasto con confirmedAt negato", async ()=> {
  const dbUtente = testEnv.authenticatedContext("gio").firestore();
  await assertFails(updateDoc(doc(dbUtente, "groups/test-1234/meals", "p-meal"), {status:"confirmed", consumed:[{ingredientId:"001", qty:90}],confirmedBy:"gio", confirmedAt:Timestamp.now()}));
});
test("Un membro può cancellare unn pasto planned", async ()=>{
  const dbUtente = testEnv.authenticatedContext("gio").firestore(); 
  await assertSucceeds(deleteDoc(doc(dbUtente, "groups/test-1234/meals", "p-meal")))
});
test("Un membro non può cancellare unn pasto confirmed", async ()=>{
  const dbUtente = testEnv.authenticatedContext("gio").firestore(); 
  await assertFails(deleteDoc(doc(dbUtente, "groups/test-1234/meals", "c-meal")));
});

test("Un membro non può confermare un pasto già confermato",async ()=>{
  const dbUtente = testEnv.authenticatedContext("gio").firestore(); 
  await assertFails(updateDoc(doc(dbUtente, "groups/test-1234/meals", "c-meal"), {status:"confirmed", consumed:[{ingredientId:"001", qty:90}],confirmedBy:"gio", confirmedAt:serverTimestamp()}))
});
test("Un membro non può confermare un un uid non suo",async ()=>{
  const dbUtente = testEnv.authenticatedContext("gio").firestore(); 
  await assertFails(updateDoc(doc(dbUtente, "groups/test-1234/meals", "c-meal"), {status:"confirmed", consumed:[{ingredientId:"001", qty:90}],confirmedBy:"vale", confirmedAt:serverTimestamp()}))
}); 

test("Un NON membro non può cancellare unn pasto planned", async ()=>{
  const dbUtente = testEnv.authenticatedContext("vale").firestore(); 
  await assertFails(deleteDoc(doc(dbUtente, "groups/test-1234/meals", "p-meal")));
});
test("Un NON membro non può leggere i pasti di un gruppo", async ()=>{
  const dbUtente = testEnv.authenticatedContext("vale").firestore(); 
  await assertFails(getDoc(doc(dbUtente, "groups/test-1234/meals", "p-meal")));
});
test("Un NON membro non può aggiornare i pasti di un gruppo", async ()=>{
  const dbUtente = testEnv.authenticatedContext("vale").firestore(); 
  await assertFails(setDoc(doc(dbUtente, "groups/test-1234/meals", "p-meal"), {recipeId:"002"}));
});
//------------------------------------TEST SU INGREDIENTI PERSONALIZZATI 
test("Un membro può creare un ingrediente senza confezione tipica", async ()=> {
  const dbUtente = testEnv.authenticatedContext("gio").firestore(); 
  await assertSucceeds(setDoc(doc(dbUtente, "groups/test-1234/ingredients", "new"), {name:"arrosticini", unit:"pz", category:"Surgelati", archived:false}))
}); 
test("Un membro non può creare un ingrediente senza archived", async ()=> {
  const dbUtente = testEnv.authenticatedContext("gio").firestore(); 
  await assertFails(setDoc(doc(dbUtente, "groups/test-1234/ingredients", "new"), {name:"arrosticini", unit:"pz", category:"Surgelati"}))
});
test("Un membro non può creare un ingrediente con nome vuoto", async ()=> {
  const dbUtente = testEnv.authenticatedContext("gio").firestore(); 
  await assertFails(setDoc(doc(dbUtente, "groups/test-1234/ingredients", "new"), {name:"", unit:"pz", category:"Surgelati", archived:false}))
});
test("Un membro non può creare un ingrediente con nome di soli spazi", async ()=> {
  const dbUtente = testEnv.authenticatedContext("gio").firestore(); 
  await assertFails(setDoc(doc(dbUtente, "groups/test-1234/ingredients", "new"), {name:"    \t \n", unit:"pz", category:"Surgelati", archived:false}))
});
test("Un membro non può creare un ingrediente con confezione tipica non numero", async ()=> {
  const dbUtente = testEnv.authenticatedContext("gio").firestore(); 
  await assertFails(setDoc(doc(dbUtente, "groups/test-1234/ingredients", "new"), {name:"arrosticini", unit:"pz", category:"Surgelati",typicalPack:"tanti" ,archived:false}))
});
test("un membro non può cancellare un ingrediente", async ()=>{
  const dbUtente = testEnv.authenticatedContext("gio").firestore();
  await assertFails(deleteDoc(doc(dbUtente, "groups/test-1234/ingredients", "test")));
})
test("Un membro non può cambiare unit con update", async ()=> {
  const dbUtente = testEnv.authenticatedContext("gio").firestore(); 
  await assertFails(updateDoc(doc(dbUtente, "groups/test-1234/ingredients", "test"), {unit:"ml"}));
}); 
test("Un membro non può impostare category a piacimento", async ()=> {
  const dbUtente = testEnv.authenticatedContext("gio").firestore(); 
  await assertFails(updateDoc(doc(dbUtente, "groups/test-1234/ingredients", "test"), {category:"Misc"}));
});
test("Un NON membro non può creare ingredienti", async ()=>{
  const dbUtente = testEnv.authenticatedContext("vale").firestore(); 
  await assertFails(setDoc(doc(dbUtente, "groups/test-1234/ingredients", "new"), {name:"arrosticini", unit:"pz", category:"Surgelati", archived:false}))
}); 
//------------------------------------TEST SU LISTA DELLA SPESA 
test("un membro può creare la lista della spesa", async ()=>{
  const dbUtente = testEnv.authenticatedContext("gio").firestore()
  await assertSucceeds(setDoc(
      doc(dbUtente, "groups/test-1234/shoppingLists/2026-11-07"), 
      {status:'open', createdBy:'gio', createdAt:serverTimestamp()}))
})
test("Un NON membro non può creare la lista della spesa", async ()=>{
  const dbUtente = testEnv.authenticatedContext("vale").firestore()
  await assertFails(setDoc(
      doc(dbUtente, "groups/test-1234/shoppingLists/2026-11-07"), 
      {status:'open', createdBy:'vale', createdAt:serverTimestamp()}))
})
test("un membro può spuntare un item della lista", async ()=>{
  const dbUtente = testEnv.authenticatedContext("gio").firestore()
  await assertSucceeds(updateDoc(doc(dbUtente, "groups/test-1234/shoppingLists/open/items/item-1"), {checked:true}))
})
test("un membro NON può modificare qty di un item della lista", async ()=>{
  const dbUtente = testEnv.authenticatedContext("gio").firestore()
  await assertFails(updateDoc(doc(dbUtente, "groups/test-1234/shoppingLists/open/items/item-1"), {qty:9}))
})
test("un membro NON può creare un item con campi extra", async ()=>{
  const dbUtente = testEnv.authenticatedContext("gio").firestore()
  await assertFails(setDoc(doc(dbUtente, "groups/test-1234/shoppingLists/open/items/item-2"), {qty:90, checked:false, vegan:true}))
})
test("un membro NON può modificare un item di lista completata", async ()=>{
  const dbUtente = testEnv.authenticatedContext("gio").firestore()
  await assertFails(updateDoc(doc(dbUtente, "groups/test-1234/shoppingLists/confirmed/items/item-1"), {checked:false}))
})
test("Un membro non può impostare qty ≤ 0 in un item", async ()=>{
  const dbUtente = testEnv.authenticatedContext("gio").firestore()
  await assertFails(setDoc(doc(dbUtente, "groups/test-1234/shoppingLists/open/items/item-2"), {qty:0, checked:false}))
})
test("Un membro non può impostare qty non numerico in un item", async ()=>{
  const dbUtente = testEnv.authenticatedContext("gio").firestore()
  await assertFails(setDoc(doc(dbUtente, "groups/test-1234/shoppingLists/open/items/item-2"), {qty:'10', checked:false}))
})
test("Un membro non può creare un item con checked a true", async ()=>{
  const dbUtente = testEnv.authenticatedContext("gio").firestore()
  await assertFails(setDoc(doc(dbUtente, "groups/test-1234/shoppingLists/open/items/item-2"), {qty:10, checked:true}))
})
test("Un membro può creare un item", async ()=>{
  const dbUtente = testEnv.authenticatedContext("gio").firestore()
  await assertSucceeds(setDoc(doc(dbUtente, "groups/test-1234/shoppingLists/open/items/item-2"), {qty:10, checked:false}))
})
test("Un membro non può creare un item in una lista completata", async ()=>{
  const dbUtente = testEnv.authenticatedContext("gio").firestore()
  await assertFails(setDoc(doc(dbUtente, "groups/test-1234/shoppingLists/confirmed/items/item-2"), {qty:10, checked:false}))
})
test("Un non membro non può spuntare un item nella lista", async ()=>{
  const dbUtente = testEnv.authenticatedContext("vale").firestore()
  await assertFails(updateDoc(doc(dbUtente, "groups/test-1234/shoppingLists/open/items/item-1"), {checked:true}))
})
test("Una creazione con uid non uguale a createdBy fallisce", async ()=>{
  const dbUtente = testEnv.authenticatedContext("gio").firestore()
  await assertFails(setDoc(
      doc(dbUtente, "groups/test-1234/shoppingLists/2026-11-07"), 
      {status:'open', createdBy:'vale', createdAt:serverTimestamp()}))
})
test("Non si può creare una lista con status confirmed", async ()=>{
  const dbUtente = testEnv.authenticatedContext("gio").firestore()
  await assertFails(setDoc(
      doc(dbUtente, "groups/test-1234/shoppingLists/2026-11-07"), 
      {status:'confirmed', createdBy:'gio', createdAt:serverTimestamp()}))
})
test("Non si può creare una lista con createdAt non timestamp", async ()=>{
  const dbUtente = testEnv.authenticatedContext("gio").firestore()
  await assertFails(setDoc(
      doc(dbUtente, "groups/test-1234/shoppingLists/2026-11-07"), 
      {status:'open', createdBy:'gio', createdAt:10}))
})
test("Un membro può confermare una lista", async ()=>{
  const dbUtente = testEnv.authenticatedContext("gio").firestore()
  await assertSucceeds(updateDoc(
      doc(dbUtente, "groups/test-1234/shoppingLists/open"), 
      {status:'confirmed', confirmedBy:'gio', confirmedAt:serverTimestamp()}))
})
test("Un membro non può riportare ad open una lista confirmed", async ()=>{
  const dbUtente = testEnv.authenticatedContext("gio").firestore()
  await assertFails(updateDoc(
      doc(dbUtente, "groups/test-1234/shoppingLists/confirmed"), 
      {status:'open'}))
})
test("Con lista open si può cancellare un item", async ()=>{
  const dbUtente = testEnv.authenticatedContext("gio").firestore()
  await assertSucceeds(deleteDoc(doc(dbUtente, "groups/test-1234/shoppingLists/open/items/item-1")))
})
test("Un membro non può impostare cheched ad un valore non booleano", async()=>{
  const dbUtente = testEnv.authenticatedContext("gio").firestore()
  await assertFails(updateDoc(doc(dbUtente, "groups/test-1234/shoppingLists/open/items/item-1"), {cheched:'true'}))
})
//---------------------------------TEST SU SHOPPINGDAY
test("Un membro imposta il giorno della settimana corretto", async ()=>{
  const dbUtente = testEnv.authenticatedContext("gio").firestore()
  await assertSucceeds(updateDoc(doc(dbUtente, "groups/test-1234"), {shoppingDay:3}))
})
test("Un membro non può impostare un giorno fuori intervallo", async ()=>{
  const dbUtente = testEnv.authenticatedContext("gio").firestore()
  await assertFails(updateDoc(doc(dbUtente, "groups/test-1234"), {shoppingDay:7}))
})
test("Un membro non può impostare un giorno non intero", async ()=>{
  const dbUtente = testEnv.authenticatedContext("gio").firestore()
  await assertFails(updateDoc(doc(dbUtente, "groups/test-1234"), {shoppingDay:2.5}))
})
test("Un membro non può aggiornare shoppingDay e nome del gruppo", async ()=>{
  const dbUtente = testEnv.authenticatedContext("gio").firestore()
  await assertFails(updateDoc(doc(dbUtente, "groups/test-1234"), {name:'change', shoppingDay:2}))
})
test("Un NON membro non può impostare shoppingDay", async ()=>{
  const dbUtente = testEnv.authenticatedContext("vale").firestore()
  await assertFails(updateDoc(doc(dbUtente, "groups/test-1234"), {shoppingDay:2}))
})
test("Un membro non può aggiornare il nome del gruppo", async ()=>{
  const dbUtente = testEnv.authenticatedContext("gio").firestore()
  await assertFails(updateDoc(doc(dbUtente, "groups/test-1234"), {name:'change'}))
})
