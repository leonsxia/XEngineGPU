import { ObstacleBase } from '../ObstacleBase';
import { GLTFModel, GeometryDesc, MeshDesc } from '../../../Models';
import { BOX_GEOMETRY } from '../../../utils/constants';

const GLTF_SRC = 'in_room/shelves/painted_wooden_cabinet_02_1k/painted_wooden_cabinet_02_1k.gltf';

class PaintedWoodenBlueCabinet extends ObstacleBase {

    _width = 1;
    _height = 2.57;
    _depth = .72;
    _frontHeight = 1.169;
    _backDepth = .388;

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
        this.gltf.setScale(scale);

        this.update();

        this.group.add(
            this.gltf.group
        );

    }

    async init() {

        await this.gltf.init();

        this.setPickLayers();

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
        const frontHeight = this._frontHeight * this.scale[1];
        const topHeight = height - frontHeight;
        const topDepth = this._backDepth * this.scale[2];
        const { physics: { mass = 0, restitution = 0, friction = 0 } = {} } = this.specs;
        
        const bottomBoxGeo = new GeometryDesc({ type: BOX_GEOMETRY, width, height: frontHeight, depth });
        const bottomBoxMesh = new MeshDesc(bottomBoxGeo);
        bottomBoxMesh.name = `${this.name}_bottomBox_mesh_desc`;
        bottomBoxMesh.position.set(0, (frontHeight - height) * .5, 0);
        bottomBoxMesh.userData.physics = { mass: mass / 2, restitution, friction };

        const topBoxGeo = new GeometryDesc({ type: BOX_GEOMETRY, width, height: topHeight, depth: topDepth });
        const topBoxMesh = new MeshDesc(topBoxGeo);
        topBoxMesh.name = `${this.name}_topBox_mesh_desc`;
        topBoxMesh.position.set(0, (height - topHeight) * .5, (topDepth - depth) * .5);
        topBoxMesh.userData.physics = { mass: mass / 2, restitution, friction };

        this.rapierInstances.push(bottomBoxMesh, topBoxMesh);

    }

}

export { PaintedWoodenBlueCabinet };