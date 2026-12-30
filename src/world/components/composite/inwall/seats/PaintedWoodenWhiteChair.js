import { ObstacleBase } from '../ObstacleBase';
import { GLTFModel, GeometryDesc, MeshDesc } from '../../../Models';
import { BOX_GEOMETRY } from '../../../utils/constants';

const GLTF_SRC = 'in_room/seats/painted_wooden_chair_01_1k/painted_wooden_chair_01_1k.gltf';

class PaintedWoodenWhiteChair extends ObstacleBase {

    _width = .433;
    _height = .964;
    _depth = .506;
    _bottomHeight = .452;
    _bottomDepth = .471;
    _bottomPosZ = .035;
    _backWidth = .377;
    _backHeight = .518;
    _backDepth = .115;
    _backPosZ = - .255 + this._bottomPosZ;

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
        const bottomHeight = this._bottomHeight * this.scale[1];
        const bottomDepth = this._bottomDepth * this.scale[2];
        const bottomPosY = (bottomHeight - height) * .5;
        const bottomPosZ = this._bottomPosZ * this.scale[2];
        const backWidth = this._backWidth * this.scale[0];
        const backHeight = this._backHeight * this.scale[1];
        const backDepth = this._backDepth * this.scale[2];
        const backPosY = (height - backHeight) * .5;
        const backPosZ = this._backPosZ * this.scale[2];
        const { physics: { mass = 0, restitution = 0, friction = 0 } = {} } = this.specs;

        const bottomBoxGeo = new GeometryDesc({ type: BOX_GEOMETRY, width, height: bottomHeight, depth: bottomDepth });
        const bottomBoxMesh = new MeshDesc(bottomBoxGeo);
        bottomBoxMesh.name = `${this.name}_bottomBox_mesh_desc`;
        bottomBoxMesh.position.set(0, bottomPosY, bottomPosZ);
        bottomBoxMesh.userData.physics = { mass: mass * 4 / 5, restitution, friction };

        const backBoxGeo = new GeometryDesc({ type: BOX_GEOMETRY, width: backWidth, height: backHeight, depth: backDepth });
        const backBoxMesh = new MeshDesc(backBoxGeo);
        backBoxMesh.name = `${this.name}_backBox_mesh_desc`;
        backBoxMesh.position.set(0, backPosY, backPosZ);
        backBoxMesh.userData.physics = { mass: mass / 5, restitution, friction };

        this.rapierInstances.push(bottomBoxMesh, backBoxMesh);

    }

}

export { PaintedWoodenWhiteChair };