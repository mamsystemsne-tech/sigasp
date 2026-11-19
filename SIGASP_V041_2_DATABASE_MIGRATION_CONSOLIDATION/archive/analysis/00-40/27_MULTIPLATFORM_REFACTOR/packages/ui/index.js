import React from "react";
export function AppShell({title,children}){
 return React.createElement("main",{style:{padding:"2rem"}},[
  React.createElement("h1",{key:"title"},title),children
 ]);
}
