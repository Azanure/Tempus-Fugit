import { Color, Matrix4, UniformsLib, UniformsUtils, Vector3, Vector4 } from 'three'

// Shader donné au Reflector de three.js : il remplit lui-même tDiffuse (l'image du reflet)
// et textureMatrix (pour savoir où lire dans cette image).
// Le Reflector copie ces uniforms : les valeurs se règlent ensuite sur son matériau.

export function creerShaderDeLEau() {
  return {
    name: 'Eau',

    uniforms: UniformsUtils.merge([
      UniformsLib.fog,
      {
        color: { value: null },
        tDiffuse: { value: null },
        textureMatrix: { value: new Matrix4() },

        carteDesVagues: { value: null },
        temps: { value: 0 },
        directionDuSoleil: { value: new Vector3(0, 1, 0) },
        couleurDuSoleil: { value: new Color('#fff3df') },
        couleurProfonde: { value: new Color('#0c2f36') },
        couleurClaire: { value: new Color('#2f7a76') },
        couleurDeLEcume: { value: new Color('#eef1ec') },

        // Les zones qui sortent de l'eau (xMin, zMin, xMax, zMax) : l'écume se forme autour.
        zonesHorsDeLEau: { value: [new Vector4(), new Vector4()] },
      },
    ]),

    vertexShader: /* glsl */ `
      uniform mat4 textureMatrix;

      varying vec4 coordonneesDuReflet;
      varying vec3 positionDansLeMonde;

      #include <fog_pars_vertex>

      void main() {
        coordonneesDuReflet = textureMatrix * vec4(position, 1.0);

        vec4 positionMonde = modelMatrix * vec4(position, 1.0);
        positionDansLeMonde = positionMonde.xyz;

        vec4 mvPosition = viewMatrix * positionMonde;
        gl_Position = projectionMatrix * mvPosition;

        #include <fog_vertex>
      }
    `,

    fragmentShader: /* glsl */ `
      uniform sampler2D tDiffuse;
      uniform sampler2D carteDesVagues;
      uniform float temps;
      uniform vec3 directionDuSoleil;
      uniform vec3 couleurDuSoleil;
      uniform vec3 couleurProfonde;
      uniform vec3 couleurClaire;
      uniform vec3 couleurDeLEcume;
      uniform vec4 zonesHorsDeLEau[2];

      varying vec4 coordonneesDuReflet;
      varying vec3 positionDansLeMonde;

      #include <fog_pars_fragment>

      vec2 lireLaPente(vec2 coordonnees) {
        return texture2D(carteDesVagues, coordonnees).xy * 2.0 - 1.0;
      }

      // Plusieurs couches de vagues qui avancent dans des directions différentes,
      // pour qu'on ne voie pas la texture se répéter.
      vec3 normaleDeLaSurface(vec2 p, float distanceALaCamera) {
        vec2 houle = lireLaPente(p / 31.0 + vec2(0.011, 0.006) * temps);
        vec2 vagues = lireLaPente(mat2(0.8, -0.6, 0.6, 0.8) * p / 9.0 + vec2(-0.018, 0.024) * temps);
        vec2 rides = lireLaPente(mat2(-0.4, 0.9, -0.9, -0.4) * p / 2.3 + vec2(0.05, 0.035) * temps);
        vec2 fremissements = lireLaPente(mat2(0.3, 0.95, -0.95, 0.3) * p / 0.8 + vec2(-0.09, 0.07) * temps);

        // Au loin, les petites vagues se fondent : on les retire pour éviter le scintillement.
        float procheDesRides = 1.0 - smoothstep(15.0, 90.0, distanceALaCamera);
        float procheDesVagues = 1.0 - smoothstep(60.0, 450.0, distanceALaCamera) * 0.6;

        vec2 pente = houle * 0.1
          + vagues * 0.14 * procheDesVagues
          + rides * 0.16 * procheDesRides
          + fremissements * 0.09 * procheDesRides;

        return normalize(vec3(pente.x, 1.0, pente.y));
      }

      float hasard(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
      }

      float bruit(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        vec2 u = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(hasard(i), hasard(i + vec2(1.0, 0.0)), u.x),
          mix(hasard(i + vec2(0.0, 1.0)), hasard(i + vec2(1.0, 1.0)), u.x),
          u.y
        );
      }

      float distanceAuRectangle(vec2 p, vec4 rectangle) {
        vec2 centre = (rectangle.xy + rectangle.zw) * 0.5;
        vec2 demiTaille = (rectangle.zw - rectangle.xy) * 0.5;
        vec2 ecart = abs(p - centre) - demiTaille;
        return length(max(ecart, 0.0)) + min(max(ecart.x, ecart.y), 0.0);
      }

      float distanceAuBord(vec2 p) {
        return min(distanceAuRectangle(p, zonesHorsDeLEau[0]), distanceAuRectangle(p, zonesHorsDeLEau[1]));
      }

      float ecumeAuBord(vec2 p) {
        float d = distanceAuBord(p) + (bruit(p * 0.8) - 0.5) * 0.3;
        if (d > 1.5) {
          return 0.0;
        }

        float vagueQuiArrive = 0.5 + 0.5 * sin(d * 6.0 - temps * 1.6 + bruit(p * 0.3) * 6.0);
        float motif = bruit(mat2(0.8, -0.6, 0.6, 0.8) * p * 2.5 + vec2(temps * 0.25, -temps * 0.15)) * 0.5
          + bruit(mat2(-0.5, 0.87, -0.87, -0.5) * p * 5.5 - vec2(temps * 0.2, 0.0)) * 0.3
          + bruit(p * 11.0) * 0.2;

        float bande = 1.0 - smoothstep(0.0, 0.9, d);
        float ecume = smoothstep(0.45, 0.8, motif * 0.7 + vagueQuiArrive * 0.3 + bande * 0.2) * bande;
        float lisere = 1.0 - smoothstep(0.0, 0.12, d);

        return clamp(max(ecume * 0.8, lisere * 0.8), 0.0, 1.0);
      }

      void main() {
        vec3 versLaCamera = cameraPosition - positionDansLeMonde;
        float distanceALaCamera = length(versLaCamera);
        versLaCamera /= distanceALaCamera;

        vec3 normale = normaleDeLaSurface(positionDansLeMonde.xz, distanceALaCamera);

        float cosinus = max(dot(normale, versLaCamera), 0.0);
        float fresnel = 0.02 + 0.98 * pow(1.0 - cosinus, 5.0);

        vec2 decalage = normale.xz * (0.003 + 0.6 / distanceALaCamera);
        vec2 coordonneesDuRefletDeforme = coordonneesDuReflet.xy / coordonneesDuReflet.w + decalage;
        vec3 reflet = texture2D(tDiffuse, coordonneesDuRefletDeforme).rgb;

        // Couleur de l'eau elle-même : plus claire quand on regarde vers le bas,
        // et un peu de lumière qui traverse les vagues tournées vers le soleil.
        float versLeBas = clamp(versLaCamera.y, 0.0, 1.0);
        vec3 couleurDeLEau = mix(couleurProfonde, couleurClaire, versLeBas * 0.6);
        float eclairage = 0.55 + 0.45 * max(dot(normale, directionDuSoleil), 0.0);
        float transparence = pow(max(dot(normale, directionDuSoleil), 0.0), 3.0) * (1.0 - fresnel);
        couleurDeLEau = couleurDeLEau * eclairage + couleurClaire * transparence * 0.25;

        vec3 rayonDuSoleil = reflect(-directionDuSoleil, normale);
        float alignement = max(dot(rayonDuSoleil, versLaCamera), 0.0);
        vec3 eclatDuSoleil = couleurDuSoleil * (pow(alignement, 900.0) * 6.0 + pow(alignement, 80.0) * 0.25);

        vec3 couleur = mix(couleurDeLEau, reflet, fresnel) + eclatDuSoleil;
        float opacite = mix(0.82, 1.0, fresnel);

        float ecume = ecumeAuBord(positionDansLeMonde.xz);
        couleur = mix(couleur, couleurDeLEcume, ecume);
        opacite = max(opacite, ecume);

        gl_FragColor = vec4(couleur, opacite);

        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        #include <fog_fragment>
      }
    `,
  }
}
