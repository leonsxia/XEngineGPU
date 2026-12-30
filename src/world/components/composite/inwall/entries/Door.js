import { createOBBBox } from '../../../physics/collisionHelper';
import { GLTFModel } from '../../../Models';
import { EntryBase } from './EntryBase';

class Door extends EntryBase {

    _width = 1;
    _height = 1;
    _depth = 1;

    _gltfScale = [1, 1, 1];
    _gltfRotation = [0, 0, 0];

    _gltfSrc;

    constructor(specs) {

        super(specs);

    }

    initComponents() {

        const { name, scale = [1, 1, 1] } = this.specs;
        const { src = this._gltfSrc, receiveShadow = true, castShadow = true } = this.specs;

        this._scale = new Array(...scale);

        // basic gltf model
        const gltfSpecs = { name: `${name}_gltf_model`, src, receiveShadow, castShadow };
        const boxSpecs = { size: { width: this._width, depth: this._depth, height: this._height } };       

        // gltf model
        this.gltf = new GLTFModel(gltfSpecs);

        // obb box
        this.box = createOBBBox(boxSpecs, `${name}_obb_box`, [0, 0, 0], [0, 0, 0], receiveShadow, castShadow);
        this.box.visible = false;

        this.update();

        this.group.add(
            this.gltf.group,
            this.box.mesh
        );

    }

    async init() {

        await this.gltf.init();

        this.setPickLayers();

    }

    update() {

        // update box scale
        this.box.setScale(this.scale);

        // update gltf scale
        const modelScale = [this.scale[0] * this._gltfScale[0], this.scale[1] * this._gltfScale[1], this.scale[2] * this._gltfScale[2]];
        this.gltf.setScale(modelScale);

        this.updateOBBs();

    }

}

export { Door };