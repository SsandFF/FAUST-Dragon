// 星翎 -- Windows native, read-only UIA adapter. Recognition and menu selectors derived
// from GptNiangNativeEffort (giabom163/gpt-niang-usage-windows-forms v1.1.0,
// Copyright (c) 2026 Local GPT Niang Widget contributors, MIT, see UPSTREAM-LICENSE.txt).
// Never activates windows, clicks, requests text patterns or reads the chat document.
using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.Globalization;
using System.IO;
using System.Runtime.InteropServices;
using System.Text;
using System.Text.RegularExpressions;
using System.Threading;
using System.Windows.Automation;
using System.Web.Script.Serialization;
using System.Linq;

namespace DragonMuse {
  public static class Signals {
    // Only unambiguous, visible controls are considered. An ordinary Send or
    // Approve button elsewhere in the window must not win over contradictory UI.
    public static string Task(int running,int ready,int approve,int tool,int pending) {
      if(running>1||ready>1||approve>1||tool>1||pending>1)return null;
      if(ready==1)return running+approve+tool+pending==0?"idle":null;
      if(pending==1 || (approve==1 && running==1))return "approval";
      if(tool==1 && approve==0)return "tool";
      return running==1?"active":null;
    }
    public static string Label(string text) {
      string clean=Regex.Replace((text??"").Trim().ToLowerInvariant(),@"[\s_\-·•]+","");
      switch(clean) {
        case "关闭":case "关":case "off":case "none":return "off";
        case "最小":case "minimal":case "minimalreasoning":return "minimal";
        case "低":case "轻":case "轻度":case "较低":case "light":case "low":return "low";
        case "中":case "中度":case "中等":case "medium":return "medium";
        case "高":case "高度":case "high":return "high";
        case "极高":case "超高":case "xhigh":case "extrahigh":case "veryhigh":return "xhigh";
        case "最大":case "最高":case "max":case "maximum":return "max";
        case "ultra":case "极致":return "ultra";
        case "持久":case "持久模式":case "持续":case "持续模式":case "persistent":case "persistentmode":return "persistent";
      }
      return null;
    }
    // Ambiguous last steps cannot imply persistent. Textual values always win.
    public static string Range(double lo,double hi,double value) {
      if(lo!=0 || hi!=Math.Truncate(hi) || hi<3 || hi>6 ||
        !Finite(value) || value<0 || value>hi || value!=Math.Truncate(value))return null;
      if(value<4)return new[]{"low","medium","high","xhigh"}[(int)value];
      if(hi>=5 && value==4)return "max";
      if(hi>=5 && value==5)return "ultra";
      return null;
    }
    private static readonly Regex effortPattern = new Regex(
      @"^(?:(?:OpenAI\s+)?GPT[\s-]*[0-9]+(?:\.[0-9]+)?(?:[\s-]+(?:Luna|Sol|Astra|Terra|Codex|Pro|Mini|Thinking))*|(?:推理|思考)强度|推理等级|reasoning effort|thinking effort|select effort)[\s,，·•:：/|—\-–]+(?<state>.+)$",RegexOptions.IgnoreCase|RegexOptions.CultureInvariant);
    public static string Composer(string text) {
      if(String.IsNullOrEmpty(text)||text.Length>110)return null;
      Match m=effortPattern.Match(text.Trim()); if(!m.Success)return null;
      return Label(Regex.Replace(m.Groups["state"].Value,@"(?i)[\s·•,，|/]+(?:[0-9]+(?:\.[0-9]+)?\s*[x×倍]|快[速捷]|fast|ultrafast|极速|标准|standard|normal)(?:速度|速)?$",""));
    }
    public static string Model(string text) {
      if(Composer(text)==null)return null;
      var m=Regex.Match(text.Trim(),@"^(?:OpenAI\s+)?(GPT[\s-]*[0-9]+(?:\.[0-9]+)?(?:[\s-]+(?:Luna|Sol|Astra|Terra|Codex|Pro|Mini|Thinking))*)",RegexOptions.IgnoreCase|RegexOptions.CultureInvariant);
      if(!m.Success)return null;
      return Regex.Replace(Regex.Replace(m.Groups[1].Value.ToLowerInvariant(),@"^gpt[\s-]*","gpt-"),@"[\s-]+","-");
    }
    public static string SuffixSpeed(string text){
      if(Composer(text)==null)return null;
      var suffix=Regex.Match(text.Trim(),@"(?i)(?:\s+|·|•|,|，|/)([0-9]+(?:\.[0-9]+)?\s*[x×倍]|快速|fast|ultrafast|极速|标准|standard|normal)(?:速度|速)?$");
      return suffix.Success?Speed(suffix.Groups[1].Value):null;
    }
    public static string Speed(string s) {
      if(string.IsNullOrWhiteSpace(s) || s.Length>84)return null;
      var t=Regex.Replace(s.Trim().ToLowerInvariant().Replace("1,5","1.5"),@"[\s,，·：:•()（）_\-]+","");
      if(Regex.IsMatch(t,@"^(?:当前|当前为|使用|已选择|选择)?(?:运行速度|响应速度|模型速度|推理速度|速度|速度模式|speed|responsespeed|servicespeed|processing|selectedspeed)?(?:为|是|当前为|current)?(?:加速|快速模式|快速|极速|fast|fastmode|priority)?(?:1\.5|1,5)(?:x|×|倍|倍速|x速度|xfaster|倍速度)(?:快速|快速模式|速度|fast)?$"))return "fast15";
      if(Regex.IsMatch(t,@"^(?:速度|速度模式|模型速度|speed|processing|servicespeed)?(?:正常速度|标准模式|标准速度|standard|标准|常规|normal|1[×x倍]|standard1x|标准1倍)$"))return "standard";
      if(Regex.IsMatch(t,@"^(?:速度|速度模式|模型速度|speed|processing|servicespeed)?(?:极速模式|极速|ultrafast|turbo|2x|2倍速|2×)$"))return "other";
      if(Regex.IsMatch(t,@"^(?:速度|速度模式|模型速度|speed|processing|servicespeed)?(?:fast|快速|快速模式|fastmode|快速速度|priority)$"))return "fast";
      return null;
    }
    public static bool Finite(double v) {return !(Double.IsNaN(v)||Double.IsInfinity(v));}
  }
}
