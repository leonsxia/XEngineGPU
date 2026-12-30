import { WorldScene } from "../WorldScene";

const scenes = [
    'Mansion',
    'Entries Test',
    'Matrix',
    'Terrain',
    'Rapier Physics',
    'Route Kanal',
    'Wood Cabin',
    'Navigation Room'
];  // scene list for scene selector

const levels = [
    {
        name: "Entries Test",
        src: 'assets/scene_objects/worldScene6.json',
        enableGui: true
    }, {
        name: "Mansion",
        src: 'assets/scene_objects/mansion.json',
        enableGui: true
    }, {
        name: "Matrix",
        src: 'assets/scene_objects/matrix.json',
        enableGui: true
    }, {
        name: "Terrain",
        src: 'assets/scene_objects/terrain.json',
        enableGui: true
    }, {
        name: "Rapier Physics",
        src: 'assets/scene_objects/rapierPhysics.json',
        enableGui: true
    }, {
        name: "Route Kanal",
        src: 'assets/scene_objects/levels/route_kanal.json',
        enableGui: true
    }, {
        name: 'Wood Cabin',
        src: 'assets/scene_objects/levels/woodCabin.json',
        enableGui: true
    }, {
        name: 'Navigation Room',
        src: 'assets/scene_objects/levels/navRoom.json',
        enableGui: true
    }
];

const buildLevels = function () {

    return [
        ...levels.map(level => new WorldScene(level))
    ];

}

export { scenes, buildLevels };