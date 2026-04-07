document.addEventListener("DOMContentLoaded", function () { 
    document.querySelector(".btn-entrar").addEventListener("click", entrarMapa);

    document.querySelectorAll(".boton-nota").forEach(btn => {
        btn.addEventListener("click", toggleNota);
    });

});

function entrarMapa() {
    const initWindow = document.querySelector(".init-window");
    fadeOut(initWindow, 1000);
   
    iniciarEnPrimerPunto();
    
}

function toggleNota() {
    const nota = this.parentElement;
    if(nota.classList.contains("oculto")){
        nota.classList.remove("oculto");
        
    }else{
        nota.classList.add("oculto");
    }
}







function fadeOut(elemento, tiempo) {
    var t = tiempo/1000
    elemento.style.transition = "opacity "+t+"s";
    elemento.style.opacity = 0;
    setTimeout(() => {
        elemento.style.display = "none";
    }, tiempo);
}