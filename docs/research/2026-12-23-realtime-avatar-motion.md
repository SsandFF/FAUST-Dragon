# FAUST Dragon · 语音驱动的实时角色动作

2026-12-23 · 技术调研备忘 · 尚未接入桌宠

**先验证一个问题。** 让同一个 3D 角色分别说两段节奏不同的语音，手势能否跟上停顿，打断时能否自然收住？建议先用 [Project XiaoChun 的嵌入接口](https://github.com/FireTable/project-xiaochun/blob/3fb992f2baae4658915c2167d233f4a52b9e34aa/packages/project-xiaochun/README.md) 和授权测试模型做独立样机。对话、记忆与语音仍由宿主负责，现有图鉴与桌宠保持原样。

[Animation Inc.](https://www.animation.inc/) 将 Ani-2 描述为在设备上实时生成全身 3D 动作的专有模型。以下项目可用于研究相似的交互体验。没有发现官方公开的 Ani-2 权重，也没有做过与其同条件的性能对比。

## 按问题找项目

项目名链接到上游，短提交号固定本次核对的版本。

| 要解决的问题 | 项目与源码快照 | 复用范围和限制 |
| --- | --- | --- |
| 说话时身体怎样自然跟随语音？ | [Project XiaoChun](https://github.com/FireTable/project-xiaochun) · [`3fb992f`](https://github.com/FireTable/project-xiaochun/tree/3fb992f2baae4658915c2167d233f4a52b9e34aa) | 首选实验。用 EMAGE 的 ONNX 版本在浏览器中推理，驱动 VRM 人形骨骼。可输入外部音频。当前嵌入接口按音量控制张嘴，细致口型还要另做。 |
| 如何让角色按要求挥手或转身？ | [Text-To-VRMA](https://github.com/Kirakun0328/text-to-vrma) · [`b5b24b6`](https://github.com/Kirakun0328/text-to-vrma/tree/b5b24b664030df29c4712e550d8a2ad0eb3944e9)、[NVIDIA ARDY](https://github.com/nv-tlabs/ardy) · [`e706e27`](https://github.com/nv-tlabs/ardy/tree/e706e27acc88070918308a10922b8f7174d0825e) | 文字生成全身动作并导出 `.vrma`。先预生成、人工挑选并缓存，实测生成耗时后再考虑即时调用。 |
| 怎样组织角色舞台和语音交互？ | [AIRI](https://github.com/moeru-ai/airi) · [`5449121`](https://github.com/moeru-ai/airi/tree/54491215fe4655880894d9235d9713ef23d38f01) | 参考 Live2D 与 VRM 的加载、[VRMA 播放](https://github.com/moeru-ai/airi/blob/54491215fe4655880894d9235d9713ef23d38f01/packages/stage-ui-three/src/composables/vrm/animation.ts)和[元音口型映射](https://github.com/moeru-ai/airi/blob/54491215fe4655880894d9235d9713ef23d38f01/packages/stage-ui-three/src/composables/vrm/lip-sync.ts)。 |
| 怎样把关键词和已有动作配到一起？ | [DLP3D](https://github.com/dlp3d-ai/dlp3d.ai) · [`a882f9f`](https://github.com/dlp3d-ai/dlp3d.ai/tree/a882f9f84967d0647e5923a5c1a84bd6cde15fb2) | [Speech2Motion](https://github.com/dlp3d-ai/speech2motion) 根据内容和时间匹配动作库，[Audio2Face](https://github.com/dlp3d-ai/audio2face) 生成面部权重。自定义角色需另备骨骼与表情映射。 |
| 能否同时生成面部与身体动作？ | [EchoAvatar](https://github.com/RobinWitch/EchoAvatar) · [`f4cabb9`](https://github.com/RobinWitch/EchoAvatar/tree/f4cabb995d20459ff5e69e255a6923c11b69b8d9) | 有[权重与 Unity 工程](https://huggingface.co/robinwitch/EchoAvatar/tree/main)。[部署说明](https://github.com/RobinWitch/EchoAvatar/blob/f4cabb995d20459ff5e69e255a6923c11b69b8d9/readme.md)建议 Windows 运行 Unity、Linux 负责推理，面部和身体并行时推荐双 RTX 3090 或更高配置。留作对照。 |
| 只有 Live2D 绑定模型时怎么办？ | [PromptSoul](https://github.com/promptwhisper/promptsoul) · [`76d3ddb`](https://github.com/promptwhisper/promptsoul/tree/76d3ddbafb9923222c22c73d34e2937af0fefdad) | 可按已有参数范围生成、预览动作曲线。适合验证眼神、倾听和表情。VRM 骨骼动画不能直接套到 Live2D 模型上。 |

## 接入时先看这三处

1. **换模完成事件。** 先准备有使用许可、带人形骨骼和 `aa` 嘴型的 `.vrm`。设置 `allowCustomModel: true`，等实例就绪，先监听 `outfit-changed`，再调用 `setModel({ url, name })`。用本次指定的名称匹配事件，排除初始通知。超时或失败时保留原画面。[SDK 发送函数](https://github.com/FireTable/project-xiaochun/blob/3fb992f2baae4658915c2167d233f4a52b9e34aa/packages/project-xiaochun/src/client.ts#L616-L626)与[换模调用](https://github.com/FireTable/project-xiaochun/blob/3fb992f2baae4658915c2167d233f4a52b9e34aa/packages/project-xiaochun/src/client.ts#L1226-L1234)显示，单独等待返回的 Promise 只能确认发出了请求。[换模完成后才会发事件](https://github.com/FireTable/project-xiaochun/blob/3fb992f2baae4658915c2167d233f4a52b9e34aa/src/embed/bridge.ts#L572-L578)。
2. **音频时钟。** 先用 `speakAudio()` 播放完整音频，再用 `speakAudioStream()` 输入 PCM。宿主自行播放时，检查 `supportsHostClock()`，设置 `audible: false` 与 `hostClock: true`，等音频开始事件再启动宿主播放器，用 `syncClock()` 同步播放位置、暂停和跳转。打断时同时停止声音和动作请求。详见[嵌入协议](https://github.com/FireTable/project-xiaochun/blob/3fb992f2baae4658915c2167d233f4a52b9e34aa/docs/EMBED.md)。
3. **两种动作分开测试。** 说话时先只看手势、躯干和节奏。挥手、点头等明确指令另用短动作片段验证衔接。龙翼、尾巴和衣摆需要独立绑定和物理控制。记录动作重叠时由哪一层控制肩、手腕与视线，尤其检查坐姿穿模和打断后的姿势跳变。

SDK 默认引用上游托管页面。使用本地素材时，先将嵌入页和模型资源部署到受控环境，检查实际网络请求。首轮使用合成音频和可公开的测试资源即可。

## 已验证的音频处理

在 Node.js 24.24.0 下，直接测试固定版本的 [hostAudio.ts](https://github.com/FireTable/project-xiaochun/blob/3fb992f2baae4658915c2167d233f4a52b9e34aa/src/director/hostAudio.ts)。输入为 440 Hz 合成单声道信号，每 20 毫秒送入一块，分别使用 16、24、48 kHz 采样率。**九组结果均通过**，分片重采样与整段重采样的 16 kHz 输出逐样本一致。

| 输入时长 | 流中已输出的切片 | 结束时补出的尾段 | 每组输出样本数 |
| --- | --- | --- | ---: |
| 0.8 秒 | 无 | 0.8 秒 | 12,800 |
| 2 秒 | 2 秒 | 无 | 32,000 |
| 7.5 秒 | 2 秒、4 秒 | 1.5 秒 | 120,000 |

默认首片要收到 2 秒音频，短句可在流结束时提前送出。这是音频长度，实际等待时间还取决于合成速度、模型加载和推理。测试没有运行 EMAGE、渲染器或完整桌宠，不能据此推断帧率与端到端延迟。

<details>
<summary>复现九组测试</summary>

在 [Project XiaoChun 的固定版本](https://github.com/FireTable/project-xiaochun/tree/3fb992f2baae4658915c2167d233f4a52b9e34aa) 源码根目录，把下列内容保存为 `check.mjs`，使用 Node.js 24.24.0 运行 `node check.mjs`。这里只导入音频工具，预期打印九行 `PASS`。

```js
import assert from 'node:assert/strict'
import { PcmSlicer, StreamResampler16k } from './src/director/hostAudio.ts'

for (const rate of [16000, 24000, 48000]) {
  for (const [seconds, expected, tailSec] of [[0.8, [], 0.8], [2, [2], 0], [7.5, [2, 4], 1.5]]) {
    const pcm = Float32Array.from({ length: rate * seconds },
      (_, i) => Math.sin(2 * Math.PI * 440 * i / rate))
    const slicer = new PcmSlicer(rate)
    const slices = []
    const step = rate / 50
    for (let i = 0; i < pcm.length; i += step) {
      slices.push(...slicer.push(pcm.subarray(i, i + step)))
    }
    assert.deepEqual(slices.map(x => x.length / rate), expected)
    const tail = slicer.flush()
    assert.equal((tail?.length ?? 0) / rate, tailSec)
    if (tail) slices.push(tail)
    const whole = new StreamResampler16k(rate).push(pcm)
    const stream = new StreamResampler16k(rate)
    let offset = 0
    for (const slice of slices) {
      const part = stream.push(slice)
      assert.deepEqual(part, whole.subarray(offset, offset + part.length))
      offset += part.length
    }
    assert.equal(offset, whole.length)
    assert.equal(offset, 16000 * seconds)
    console.log('PASS', rate, seconds)
  }
}
```

</details>

## 下次实验记录

- [ ] 用同一段语音分别关闭和启用动作推理，记录从收到第一块音频到出声、到首个可见动作的时间。冷启动和预热后分开记。
- [ ] 对比短句、长句、句中停顿和中途打断。观察嘴型是否及时收住、肩手是否突跳、上一句话的动作是否残留。
- [ ] 先测 1080p，再测 1440p。记录分辨率、帧时间中位数与第 95 百分位、CPU 和显存占用。分开报告动作推理耗时与实际显示帧率。
- [ ] 通过以上测试后，再比较实时生成、预制片段和两者混合的效果，决定是否引入新依赖。

## 复用与许可

上表六个应用与框架的主代码采用 MIT 许可，另列的 NVIDIA ARDY 代码采用 Apache-2.0。发布前逐项核对代码、权重、角色、动作、声音和运行时。特别留意 [XiaoChun 的 EMAGE 转换说明](https://github.com/FireTable/project-xiaochun/blob/3fb992f2baae4658915c2167d233f4a52b9e34aa/packages/emage-onnx/NOTICE)、[ARDY 各权重的许可表](https://github.com/nv-tlabs/ardy/blob/e706e27acc88070918308a10922b8f7174d0825e/README.md)和 EchoAvatar 独立下载的模型与素材。本笔记只收录研究记录、上游链接和测试方法。
