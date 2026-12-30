import { chromeUniforms } from "./chrome";
import type { Frame } from "./types";

const wgsl = /* wgsl */ `
struct Params { view:vec4f, inputData:vec4f, base:vec4f, edge:vec4f }
@group(0) @binding(0) var<uniform> p: Params;
@vertex fn vertexMain(@builtin(vertex_index) n:u32)->@builtin(position) vec4f {
  return vec4f(vec2f(f32((n<<1u)&2u),f32(n&2u))*2.0-1.0,0.0,1.0);
}
@fragment fn fragmentMain(@builtin(position) pos:vec4f)->@location(0) vec4f {
  let uv=(pos.xy*2.0-p.view.xy)*vec2f(1.,-1.)/p.view.y;
  let d=uv-p.inputData.xy;
  let coord=(uv+vec2f(d.y,-d.x)*p.inputData.w*1.6/(1.+4.*dot(d,d)))*p.view.w;
  let x=coord.x; let y=coord.y; let t=p.view.z; let warp=p.inputData.z;
  let a=x+0.62*warp*sin(y*2.3+t+cos(x*1.54-t));
  let c=y+0.58*warp*cos(2.1*a-t+sin(y*1.5+t));
  let f=sin(a*1.8+t)+sin(c*2.7+0.65*a-t)+0.33*cos(4.*c-2.*a+t);
  let m=0.5+0.5*sin(f*2.8+0.72*a);
  let L=m*m*m*0.88+0.07;
  let spec=0.92*pow(m,22.)+0.93/(1.+1800.*(m-0.35)*(m-0.35));
  let glint=pow(1.-m,5.)*(0.55+0.43*cos(a-t));
  return vec4f(L*p.base.xyz+glint*vec3f(p.base.w,p.edge.xy)+vec3f(spec),1.);
}`;

export async function startChrome(canvas: HTMLCanvasElement, onLost: () => void) {
  const adapter = await navigator.gpu?.requestAdapter({ powerPreference: "low-power" });
  if (!adapter) throw Error("WebGPU unavailable");
  const device = await adapter.requestDevice();
  try {
    const format = navigator.gpu.getPreferredCanvasFormat();
    const shader = device.createShaderModule({ code: wgsl });
    const pipeline = await device.createRenderPipelineAsync({
      layout: "auto",
      vertex: { module: shader, entryPoint: "vertexMain" },
      fragment: { module: shader, entryPoint: "fragmentMain", targets: [{ format }] },
    });
    const context = canvas.getContext("webgpu");
    if (!context) throw Error("WebGPU canvas unavailable");
    context.configure({ device, format, alphaMode: "opaque" });
    const uniform = device.createBuffer({
      size: 64,
      usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST,
    });
    const bind = device.createBindGroup({
      layout: pipeline.getBindGroupLayout(0),
      entries: [{ binding: 0, resource: { buffer: uniform } }],
    });
    void device.lost.then((info) => {
      if (info.reason !== "destroyed") onLost();
    });
    return {
      render(frame: Frame) {
        device.queue.writeBuffer(uniform, 0, chromeUniforms(frame));
        const encoder = device.createCommandEncoder();
        const pass = encoder.beginRenderPass({
          colorAttachments: [
            {
              view: context.getCurrentTexture().createView(),
              loadOp: "clear",
              storeOp: "store",
              clearValue: [0, 0, 0, 1],
            },
          ],
        });
        pass.setPipeline(pipeline);
        pass.setBindGroup(0, bind);
        pass.draw(3);
        pass.end();
        device.queue.submit([encoder.finish()]);
      },
      dispose() {
        uniform.destroy();
        device.destroy();
      },
    };
  } catch (error) {
    device.destroy();
    throw error;
  }
}
