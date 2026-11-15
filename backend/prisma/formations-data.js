// Contenu des 3 cours de sensibilisation au phishing (US35, US37).
// bonneReponse = index (à partir de 0) de la bonne option.
module.exports = [
  {
    titre: `Comprendre le phishing`,
    description: `Découvrez ce qu'est l'hameçonnage, ses différentes formes et pourquoi les employés sont la cible préférée des attaquants.`,
    dureeMinutes: 15,
    sections: [
      {
        titre: `Qu'est-ce que le phishing ?`,
        contenu: `Le phishing (ou hameçonnage) est une technique de fraude où un attaquant se fait passer pour une personne ou une organisation de confiance (collègue, banque, service informatique, transporteur) afin de vous pousser à agir : cliquer sur un lien, ouvrir une pièce jointe ou donner des informations confidentielles.\n\nLe phishing est le premier vecteur d'attaque informatique en entreprise. La raison est simple : il est plus facile de tromper une personne que de casser un système de sécurité.\n\nL'objectif de l'attaquant est le plus souvent de voler des identifiants, d'installer un logiciel malveillant ou de provoquer un virement frauduleux.`,
      },
      {
        titre: `Les différents types d'attaques`,
        contenu: `Le phishing prend plusieurs formes :\n\n• Phishing de masse : le même message est envoyé à des milliers de personnes (faux colis, faux compte bloqué).\n• Spear phishing : l'email est personnalisé pour une personne précise, avec son nom, son poste ou ses projets.\n• Whaling : le spear phishing vise un dirigeant ou un responsable financier.\n• Smishing : l'attaque passe par SMS.\n• Vishing : l'attaque passe par un appel téléphonique.\n• Fraude au président : un faux dirigeant demande un virement urgent et confidentiel.\n\nLes canaux changent, mais le principe reste le même : créer de la confiance ou de la peur pour obtenir une action rapide.`,
      },
      {
        titre: `Déroulement d'une attaque`,
        contenu: `Une attaque de phishing suit généralement ces étapes :\n\n1. Préparation : l'attaquant collecte des informations (réseaux sociaux, sites d'entreprise) et crée un faux site ou un faux message crédible.\n2. Envoi : le message est diffusé aux cibles.\n3. Hameçonnage : la victime clique, ouvre le fichier ou saisit ses identifiants sur une fausse page.\n4. Exploitation : l'attaquant utilise les identifiants volés, accède aux données ou se déplace dans le réseau de l'entreprise.\n\nUn seul clic suffit parfois pour compromettre toute une organisation.`,
      },
      {
        titre: `Pourquoi les employés sont ciblés`,
        contenu: `Les attaquants visent les employés parce qu'ils ont des accès légitimes aux outils et aux données de l'entreprise.\n\nIls exploitent des réactions humaines normales : l'urgence, la peur d'une sanction, la curiosité, l'envie d'aider un collègue ou le respect de l'autorité.\n\nLes conséquences pour l'entreprise peuvent être graves : vol de données, blocage des systèmes par rançongiciel, pertes financières et atteinte à la réputation.\n\nLa bonne nouvelle : un employé informé et attentif est la meilleure défense.`,
      },
    ],
    quiz: [
      { enonce: `Qu'est-ce que le phishing ?`, options: [`Un virus qui détruit les fichiers`, `Une technique de fraude qui se fait passer pour une source de confiance`, `Une panne du serveur de messagerie`, `Un logiciel de sauvegarde`], bonneReponse: 1, explication: `Le phishing consiste à usurper l'identité d'une source de confiance pour pousser la victime à agir.` },
      { enonce: `Quel type d'attaque est personnalisé pour une cible précise ?`, options: [`Le phishing de masse`, `Le spam`, `Le spear phishing`, `Le smishing`], bonneReponse: 2, explication: `Le spear phishing utilise des informations sur la victime (nom, poste, projets) pour paraître crédible.` },
      { enonce: `Le smishing est du phishing réalisé par…`, options: [`Appel téléphonique`, `SMS`, `Réseau social uniquement`, `Courrier postal`], bonneReponse: 1, explication: `Smishing vient de SMS. Le vishing, lui, passe par la voix.` },
      { enonce: `Pourquoi les attaquants ciblent-ils les employés ?`, options: [`Les employés ont des accès légitimes et peuvent être trompés plus facilement qu'un système`, `Les employés n'ont aucun accès utile`, `Les pare-feux sont inutiles`, `Les employés ne reçoivent jamais d'emails`], bonneReponse: 0, explication: `Tromper une personne est souvent plus simple que contourner une protection technique.` },
      { enonce: `Quelle émotion les attaquants exploitent-ils le plus souvent ?`, options: [`L'ennui`, `L'urgence et la peur`, `La joie`, `La fatigue uniquement`], bonneReponse: 1, explication: `L'urgence et la peur poussent à agir sans réfléchir.` },
    ],
  },
  {
    titre: `Reconnaître un email de phishing`,
    description: `Apprenez à repérer les indices qui trahissent un email frauduleux : expéditeur, contenu, liens et pièces jointes.`,
    dureeMinutes: 20,
    sections: [
      {
        titre: `Vérifier l'expéditeur`,
        contenu: `Le nom affiché peut être falsifié facilement. Regardez toujours l'adresse email complète.\n\nSignaux d'alerte :\n• Un domaine qui ressemble au vrai mais qui est légèrement modifié (support@micr0soft.com, rh@entreprise-info.net au lieu du domaine officiel).\n• Une adresse personnelle (gmail, outlook) pour un message censé venir d'un service officiel.\n• Un expéditeur inattendu qui prétend connaître votre situation.\n\nAstuce : si le message vient de quelqu'un que vous connaissez mais paraît étrange, contactez cette personne par un autre canal (téléphone, messagerie interne).`,
      },
      {
        titre: `Analyser le contenu du message`,
        contenu: `Un email de phishing cherche à vous faire réagir vite. Méfiez-vous de :\n\n• L'urgence : « votre compte sera supprimé dans 24 h », « action immédiate requise ».\n• Les menaces ou les récompenses : amende, blocage, cadeau, remboursement.\n• Une salutation générique (« Cher client », « Bonjour utilisateur ») alors que l'organisme devrait connaître votre nom.\n• Les fautes d'orthographe, une mise en page étrange ou une traduction maladroite.\n• Une demande inhabituelle : mot de passe, code reçu par SMS, coordonnées bancaires.\n\nUne entreprise sérieuse ne vous demandera jamais votre mot de passe par email.`,
      },
      {
        titre: `Liens et pièces jointes`,
        contenu: `Avant de cliquer, survolez le lien avec la souris (sans cliquer) : l'adresse réelle s'affiche en bas de la fenêtre. Si elle ne correspond pas au texte du lien ou au site officiel, ne cliquez pas.\n\nPièges fréquents :\n• Adresses raccourcies qui cachent la destination.\n• Faux sites dont le nom contient le vrai nom (securite-banque.exemple.com).\n• Pièces jointes inattendues : .zip, .html, .exe, ou documents Office qui demandent d'activer les macros.\n\nEn cas de doute, ne cliquez pas : allez directement sur le site officiel en tapant l'adresse vous-même.`,
      },
      {
        titre: `Exemples concrets et liste de contrôle`,
        contenu: `Trois scénarios classiques :\n\n1. Faux support IT : « Votre mot de passe expire aujourd'hui, cliquez ici pour le conserver. »\n2. Faux colis : « Votre colis n'a pas pu être livré, payez 1,99 € de frais. »\n3. Faux RH : « Consultez votre nouvelle fiche de paie / le règlement interne mis à jour. »\n\nListe de contrôle avant de cliquer :\n☐ Je connais l'expéditeur et son adresse est correcte.\n☐ Le message est attendu et cohérent.\n☐ Aucune urgence ni menace.\n☐ Le lien mène bien au site officiel.\n☐ La pièce jointe est attendue.\n\nUn seul « non » suffit pour s'arrêter et vérifier.`,
      },
    ],
    quiz: [
      { enonce: `Quel indice montre qu'une adresse expéditeur est suspecte ?`, options: [`Elle contient le nom de l'entreprise`, `Le domaine ressemble au vrai mais est légèrement modifié`, `Elle est écrite en minuscules`, `Elle est courte`], bonneReponse: 1, explication: `Les attaquants imitent les domaines officiels avec de petites variations (chiffres à la place de lettres, extension différente).` },
      { enonce: `Comment vérifier où mène un lien sans risque ?`, options: [`Cliquer dessus pour voir`, `Le survoler avec la souris sans cliquer`, `Le transférer à tous ses collègues`, `Ouvrir la pièce jointe`], bonneReponse: 1, explication: `Le survol affiche l'adresse réelle de destination sans ouvrir la page.` },
      { enonce: `Quel élément d'un email est un signal d'alerte ?`, options: [`Une salutation avec votre prénom`, `Un message qui exige une action sous 24 h sous peine de suspension`, `Une signature avec le logo`, `Un objet court`], bonneReponse: 1, explication: `L'urgence et la menace sont des techniques classiques pour empêcher de réfléchir.` },
      { enonce: `Une pièce jointe inattendue vous demande d'activer les macros. Que faites-vous ?`, options: [`Je les active pour lire le document`, `Je ne l'ouvre pas et je vérifie avec l'expéditeur par un autre canal`, `Je la transfère à un collègue`, `Je l'enregistre sur mon bureau`], bonneReponse: 1, explication: `Activer les macros est une méthode courante pour installer un logiciel malveillant.` },
      { enonce: `Un service informatique peut-il vous demander votre mot de passe par email ?`, options: [`Oui, pour une vérification`, `Oui, si l'email est bien présenté`, `Non, jamais`, `Seulement le vendredi`], bonneReponse: 2, explication: `Aucun service légitime ne demande un mot de passe par email.` },
    ],
  },
  {
    titre: `Se protéger contre le phishing`,
    description: `Adoptez les bons réflexes : que faire face à un email suspect, comment sécuriser vos comptes et comment réagir si vous avez cliqué.`,
    dureeMinutes: 20,
    sections: [
      {
        titre: `Les bons réflexes face à un email suspect`,
        contenu: `Face à un message douteux, appliquez la règle « Stop, Vérifier, Signaler » :\n\n1. Stop : ne cliquez pas, n'ouvrez pas de pièce jointe, ne répondez pas.\n2. Vérifier : contactez l'expéditeur supposé par un autre canal (téléphone, messagerie interne) ou allez sur le site officiel en tapant l'adresse.\n3. Signaler : transmettez le message au service informatique ou utilisez le bouton de signalement.\n\nPrendre 30 secondes pour vérifier évite des semaines de dégâts.`,
      },
      {
        titre: `Mots de passe et authentification forte`,
        contenu: `Un mot de passe volé ne doit pas suffire à entrer dans votre compte.\n\n• Utilisez un mot de passe long et unique pour chaque service (au moins 12 caractères, ou une phrase de passe).\n• Utilisez un gestionnaire de mots de passe plutôt que de les réutiliser ou de les noter.\n• Activez l'authentification multifacteur (MFA) partout où c'est possible : même si l'attaquant a votre mot de passe, il lui manque le second facteur.\n• Ne communiquez jamais un code reçu par SMS ou application : il ne doit servir qu'à vous.\n\nUn gestionnaire de mots de passe remplit uniquement les vrais sites : il ne reconnaîtra pas un faux.`,
      },
      {
        titre: `J'ai cliqué : que faire ?`,
        contenu: `Cliquer n'est pas une faute grave, ne pas le dire l'est. Plus vous réagissez vite, plus les dégâts sont limités.\n\n1. Déconnectez-vous de la page et fermez-la. Si vous avez téléchargé un fichier, ne l'ouvrez pas.\n2. Si vous avez saisi un mot de passe, changez-le immédiatement depuis le site officiel, ainsi que partout où vous l'utilisiez.\n3. Prévenez tout de suite le service informatique en indiquant ce qui s'est passé.\n4. Surveillez vos comptes et signalez toute activité inhabituelle.\n\nLa transparence permet à l'entreprise de bloquer l'attaque avant qu'elle ne se propage.`,
      },
      {
        titre: `Adopter les bonnes pratiques au quotidien`,
        contenu: `La vigilance est une habitude :\n\n• Gardez vos appareils et logiciels à jour.\n• Verrouillez votre session quand vous vous éloignez.\n• Limitez les informations professionnelles et personnelles publiées en ligne : elles servent à personnaliser les attaques.\n• Méfiez-vous des réseaux Wi-Fi publics pour les accès sensibles.\n• Participez aux simulations de phishing de votre entreprise : elles servent à apprendre, pas à sanctionner.\n• En cas de doute, demandez : personne ne vous reprochera d'avoir vérifié.`,
      },
    ],
    quiz: [
      { enonce: `Quelle est la bonne démarche face à un email suspect ?`, options: [`Cliquer pour vérifier`, `Stop, vérifier par un autre canal, signaler`, `Répondre pour demander des précisions`, `Le transférer à ses collègues`], bonneReponse: 1, explication: `On ne clique pas, on vérifie via un canal sûr et on signale.` },
      { enonce: `À quoi sert l'authentification multifacteur (MFA) ?`, options: [`À accélérer la connexion`, `À empêcher l'accès même si le mot de passe est volé`, `À remplacer l'antivirus`, `À chiffrer les emails`], bonneReponse: 1, explication: `Le second facteur manque à l'attaquant qui ne possède que le mot de passe.` },
      { enonce: `Vous avez saisi votre mot de passe sur un faux site. Que faites-vous en premier ?`, options: [`Rien, c'est probablement sans danger`, `Je change mon mot de passe sur le site officiel et je préviens le service informatique`, `J'attends de voir s'il se passe quelque chose`, `Je redémarre mon ordinateur`], bonneReponse: 1, explication: `Il faut agir vite : changer le mot de passe et alerter pour limiter les dégâts.` },
      { enonce: `Un collègue vous demande par SMS le code de vérification que vous venez de recevoir. Que faites-vous ?`, options: [`Je le donne, c'est un collègue`, `Je refuse : ce code est personnel et je préviens l'informatique`, `Je le donne mais je change mon mot de passe après`, `Je lui envoie une capture d'écran`], bonneReponse: 1, explication: `Un code de vérification ne doit jamais être partagé : c'est souvent un attaquant qui tente de se connecter.` },
      { enonce: `Pourquoi signaler un clic accidentel est-il important ?`, options: [`Pour être sanctionné`, `Pour permettre de bloquer l'attaque avant qu'elle ne se propage`, `Pour que l'email soit supprimé de la boîte de réception`, `Ce n'est pas important`], bonneReponse: 1, explication: `Une réaction rapide limite l'impact. Le signalement n'est pas une sanction mais une protection.` },
    ],
  },
];
