import Link from "next/link";

const modules=[
 ["Achats","/procurement","Demandes, validations et commandes"],
 ["Stocks","/inventory","Réceptions, mouvements et inventaires"],
 ["Workflow","/workflow","Tâches et décisions"],
 ["Finance","/finance","Événements et écritures"],
 ["Administration","/admin","Utilisateurs et permissions"]
];

export default function Page(){
 return (
  <main>
   <h1>SIGASP — Tableau de bord</h1>
   <p>Système intégré de gestion des achats, stocks et paiements.</p>
   <section>
    {modules.map(([name,path,description])=>(
     <article key={path}>
      <h2><Link href={path}>{name}</Link></h2>
      <p>{description}</p>
     </article>
    ))}
   </section>
  </main>
 );
}
