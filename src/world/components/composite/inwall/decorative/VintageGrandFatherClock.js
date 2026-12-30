import { ObstacleBase } from '../ObstacleBase';
import { GLTFModel, GeometryDesc, MeshDesc } from '../../../Models';
import { BOX_GEOMETRY } from '../../../utils/constants';

const GLTF_SRC = 'in_room/decorative/vintage_grandfather_clock_01_1k/vintage_grandfather_clock_01_1k.gltf';

class VintageGrandfatherClock extends ObstacleBase {

    _width = .613;
    _height = 2.2;
    _depth = .416;

    gltf;

    constructor(specs) {

        super(specs);

        const { name, scale = [1, 1, 1] } = specs;
        const { src = GLTF_SRC, receiveShadow = true, castShadow = true } = specs;

        this._scale = new Array(...scale);

        // basic gltf model
        const gltfSpecs = { name: `${name}_gltf_model`, src, receiveShadow, castShadow };

        // gltf model
        this.gltf = new GLTFModel(gltfSpecs);

        this.update(false);

        this.group.add(
            this.gltf.group
        );

    }

    async init() {

        await this.gltf.init();

        this.setPickLayers();

        // remove glass
        const cylinder001_1 = this.gltf.meshes.find(m => m.name === 'Cylinder001_1');

        cylinder001_1.parent.remove(cylinder001_1);

    }

    update() {
    
        // update gltf scale
        this.gltf.setScale(this.scale);

    }

    addRapierInstances(needClear = true) {

        if (needClear) this.clearRapierInstances();

        const width = this._width * this.scale[0];
        const height = this._height * this.scale[1];
        const depth = this._depth * this.scale[2];
        const { physics: { mass = 0, restitution = 0, friction = 0 } = {} } = this.specs;

        const boxGeo = new GeometryDesc({ type: BOX_GEOMETRY, width, height, depth });
        const boxMesh = new MeshDesc(boxGeo);
        boxMesh.name = `${this.name}_box_mesh_desc`;
        boxMesh.userData.physics = { mass, restitution, friction };

        this.rapierInstances.push(boxMesh);

    }

}

export { VintageGrandfatherClock };