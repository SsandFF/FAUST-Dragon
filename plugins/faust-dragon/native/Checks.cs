using System;
namespace DragonMuse {
  static class Checks {
    static int n=0;
    static void Expect(string got,string want) {
      ++n;if(got!=want)throw new Exception("Check #"+n+" failed: got "+got+" expected "+want);
    }
    public static int Run(){
      string[] order={"low","medium","high","xhigh","max","ultra","persistent"};
      string[] zh={"低","中","高","极高","最高","Ultra","持久"};
      for(int i=0;i<order.Length;++i){
        Expect(Signals.Label(order[i]),order[i]);
        Expect(Signals.Composer("GPT-6.1 Sol "+zh[i]),order[i]);
        Expect(Signals.Composer("GPT-6 Astra "+order[i]+" · 1.5×"),order[i]);
        if(i<=5)Expect(Signals.Range(0,5,i),order[i]);
      }
      Expect(Signals.Label("Extra high"),"xhigh");
      Expect(Signals.Label("Persistent mode"),"persistent");
      Expect(Signals.Composer("GPT-6 Astra 最高"),"max");
      Expect(Signals.Composer("GPT-6 Astra Ultra"),"ultra");
      Expect(Signals.Composer("GPT-6 Astra 继续工作"),null);
      Expect(Signals.Composer("请总结GPT-6 Astra Persistent"),null);
      Expect(Signals.Composer("其他对话"),null);
      Expect(Signals.Range(0,6,6),null);
      Expect(Signals.Range(0,4,4),null);
      Expect(Signals.Range(1,5,4),null);
      Expect(Signals.Range(0,5,2.1),null);
      Expect(Signals.Range(0,8,6),null);
      Expect(Signals.Range(0,6,double.NaN),null);
      Expect(Signals.Speed("1.5x"),"fast15");
      Expect(Signals.Speed("1,5×"),"fast15");
      Expect(Signals.SuffixSpeed("GPT-6 Astra Persistent 1.5x"),"fast15");
      Expect(Signals.SuffixSpeed("GPT-6.1 Sol Max 快速"),"fast");
      Expect(Signals.SuffixSpeed("GPT-6.1 Sol Max 标准"),"standard");
      Expect(Signals.SuffixSpeed("任意文字 1.5x"),null);
      Expect(Signals.Speed("速度：1.5 倍速"),"fast15");
      Expect(Signals.Speed("快速（1.5×）"),"fast15");
      Expect(Signals.Speed("快速模式"),"fast");
      Expect(Signals.Speed("标准"),"standard");
      Expect(Signals.Speed("2×"),"other");
      Expect(Signals.Speed("麻烦设置 1.5 倍"),null);
      Expect(Signals.Model("GPT-6.3 Astra  Persistent"),"gpt-6.3-astra");
      Expect(Signals.Model("GPT-5.3-Codex High 1.5×"),"gpt-5.3-codex");
      Expect(Signals.Model("GPT-5.3-Codex High invalid"),null);
      Expect(Signals.Model("推理强度 高"),null);
      Expect(Signals.SuffixSpeed("GPT-6.3 Astra 最高 Ultrafast"),"other");
      Expect(Signals.SuffixSpeed("GPT-6.3 Astra High Standard"),"standard");
      Expect(Signals.Task(1,0,0,0,0),"active");
      Expect(Signals.Task(0,1,0,0,0),"idle");
      Expect(Signals.Task(1,0,1,0,0),"approval");
      Expect(Signals.Task(0,0,0,0,1),"approval");
      Expect(Signals.Task(1,0,0,1,0),"tool");
      Expect(Signals.Task(0,0,0,1,0),"tool");
      Expect(Signals.Task(1,0,1,1,0),"approval");
      Expect(Signals.Task(0,0,1,0,0),null);
      Expect(Signals.Task(0,0,0,0,0),null);
      Expect(Signals.Task(1,1,0,0,0),null);
      Expect(Signals.Task(0,1,0,1,0),null);
      Expect(Signals.Task(2,0,0,0,0),null);
      Expect(Signals.Task(0,1,0,0,1),null);
      Console.WriteLine("Signals OK: "+n);
      return 0;
    }
  }
}
